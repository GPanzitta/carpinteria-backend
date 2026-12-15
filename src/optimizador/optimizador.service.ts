import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Obra } from '../obras/entities/obra.entity';
import { PanolService } from '../panol/panol.service';
import { buscarPerfilCatalogo } from '../modena/catalogos-extrusoras';
import {
  CorteRequeridoInput,
  OpcionesOptimizacion,
  ResultadoOptimizacionObra,
  exportarPlanCorteCsv,
  optimizarCortes1D,
} from './optimizador-corte.util';
import { optimizarVidrio2D, type PiezaVidrioInput } from './optimizador-vidrio-2d.util';

@Injectable()
export class OptimizadorService {
  constructor(
    private readonly panolService: PanolService,
    @InjectRepository(Obra)
    private readonly obraRepo: Repository<Obra>,
  ) {}

  async simularConRetazosPanol(
    companyId: string,
    cortes: CorteRequeridoInput[],
    opciones: OpcionesOptimizacion = {},
    usarRetazosPanol = true,
  ): Promise<ResultadoOptimizacionObra> {
    const [retazos, stockBarras] = await Promise.all([
      usarRetazosPanol ? this.panolService.listarRetazos(companyId, true) : Promise.resolve([]),
      this.panolService.listarBarras(companyId),
    ]);
    const largosAlternativosStock = stockBarras
      .map((b) => Number(b.largoAlternativoMm || 0))
      .filter((x) => x >= 1500);
    const largosMerge = Array.from(
      new Set([...(opciones.largosAlternativosMm || []), ...largosAlternativosStock]),
    );
    return optimizarCortes1D(
      cortes,
      retazos.map((r) => ({
        id: r.id,
        codigoRetazo: r.codigoRetazo,
        codigoPerfil: r.codigoPerfil,
        colorAluminio: r.colorAluminio,
        largoMm: r.largoMm,
        ubicacionRack: r.ubicacionRack,
      })),
      {
        ...opciones,
        ...(largosMerge.length ? { largosAlternativosMm: largosMerge } : {}),
      },
    );
  }

  async simularLoteMultiObra(
    companyId: string,
    obraIds: string[],
    usarRetazosPanol = true,
    opciones: OpcionesOptimizacion = {},
  ) {
    if (!obraIds?.length) {
      return {
        obrasIncluidas: [],
        totalCortes: 0,
        resultado: await this.simularConRetazosPanol(companyId, [], { compararEstrategias: true, ...opciones }, usarRetazosPanol),
      };
    }

    const obras = await this.obraRepo.find({
      where: { companyId, id: In(obraIds) },
      relations: ['aberturas'],
    });

    const cortes: CorteRequeridoInput[] = [];
    for (const obra of obras) {
      for (const ab of obra.aberturas || []) {
        const cantAb = Math.max(1, ab.cantidad || 1);
        const linea = (ab.despieceJson as any)?.personalizacion?.lineaSistema || (ab.despieceJson as any)?.lineaSistema;
        for (const perf of ab.despieceJson?.perfiles || []) {
          const info = buscarPerfilCatalogo(perf.codigo, linea);
          cortes.push({
            codigoPerfil: perf.codigo,
            descripcionPerfil: perf.descripcion,
            colorAluminio: ab.colorAluminio || 'Blanco Pintado',
            largoBarraMm: info?.largoBarraMm ?? (ab.despieceJson as any)?.largoBarraMm,
            medidaMm: perf.medidaMm,
            cantidad: (perf.cantidad || 1) * cantAb,
            corte: perf.corte,
            etiquetaAbertura: `${obra.codigo} · ${ab.etiqueta}`,
          });
        }
      }
    }

    const resultado = await this.simularConRetazosPanol(
      companyId,
      cortes,
      { compararEstrategias: true, ...opciones },
      usarRetazosPanol,
    );
    return {
      obrasIncluidas: obras.map((o) => ({ id: o.id, codigo: o.codigo, nombreObra: o.nombreObra })),
      totalCortes: cortes.reduce((s, c) => s + c.cantidad, 0),
      resultado,
    };
  }

  async optimizarVidriosMultiObra(
    companyId: string,
    obraIds: string[],
    anchoPlanchaMm = 3210,
    altoPlanchaMm = 2400,
  ) {
    const obras = obraIds?.length
      ? await this.obraRepo.find({ where: { companyId, id: In(obraIds) }, relations: ['aberturas'] })
      : [];

    const piezas: PiezaVidrioInput[] = [];
    for (const obra of obras) {
      for (const ab of obra.aberturas || []) {
        const cantAb = Math.max(1, ab.cantidad || 1);
        const vidrios = ab.despieceJson?.vidrios || [];
        if (vidrios.length > 0) {
          for (const v of vidrios) {
            piezas.push({
              obraCodigo: obra.codigo,
              etiqueta: ab.etiqueta,
              composicion: ab.composicionVidrio || v.composicion || 'Float 4mm',
              anchoMm: v.anchoMm,
              altoMm: v.altoMm,
              cantidad: (v.cantidad || 1) * cantAb,
            });
          }
        } else if (!String(ab.tipologia || '').toUpperCase().startsWith('POR')) {
          piezas.push({
            obraCodigo: obra.codigo,
            etiqueta: ab.etiqueta,
            composicion: ab.composicionVidrio || 'Float 4mm',
            anchoMm: Math.max(200, ab.anchoMm - 90),
            altoMm: Math.max(200, ab.altoMm - 90),
            cantidad: cantAb,
          });
        }
      }
    }

    return optimizarVidrio2D(piezas, anchoPlanchaMm, altoPlanchaMm);
  }

  generarCsv(resultado: ResultadoOptimizacionObra): string {
    return exportarPlanCorteCsv(resultado);
  }
}
