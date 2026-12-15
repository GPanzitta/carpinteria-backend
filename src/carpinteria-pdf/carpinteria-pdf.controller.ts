import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import * as QRCode from 'qrcode';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { ObrasService } from '../obras/obras.service';
import { CompaniesService } from '../companies/companies.service';
import { CarpinteriaPdfService, type TipoPdfCarpinteria } from './carpinteria-pdf.service';
import { generarDxfObra } from '../modena/dxf-export.util';

@Controller('carpinteria-pdf')
@Auth()
export class CarpinteriaPdfController {
  constructor(
    private readonly pdfService: CarpinteriaPdfService,
    private readonly obrasService: ObrasService,
    private readonly companiesService: CompaniesService,
  ) {}

  private escHtml(v: unknown): string {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  @Get(':obraId/etiquetas-qr')
  async descargarEtiquetasQr(
    @GetUser() user: User,
    @Param('obraId', ParseUUIDPipe) obraId: string,
    @Res() res: Response,
  ) {
    const obra = await this.obrasService.obtenerObra(user.companyId!, obraId);
    const tarjetas: string[] = [];

    for (const ab of obra.aberturas || []) {
      const qrDataUrl = await QRCode.toDataURL(`ABR:${ab.id}`, { width: 96, margin: 1 });
      const perfiles = ab.despieceJson?.perfiles || [];
      for (const p of perfiles) {
        tarjetas.push(`
          <div class="label">
            <div class="hdr"><span>${this.escHtml(obra.codigo)}</span><strong>${this.escHtml(ab.etiqueta)} · ${this.escHtml(ab.tipologia)}</strong></div>
            <div class="mid">
              <div class="info">
                <div class="code">${this.escHtml(p.codigo)} — ${this.escHtml(p.medidaMm)} mm (${this.escHtml(p.corte)})</div>
                <div>${this.escHtml(p.posicion)}</div>
                <div class="sub">${this.escHtml(ab.colorAluminio)} · Cant: ${p.cantidad * Math.max(1, ab.cantidad)} · ${this.escHtml(ab.ubicacionObra || 'General')}</div>
              </div>
              <img class="qr" src="${qrDataUrl}" alt="QR" />
            </div>
          </div>
        `);
      }
      tarjetas.push(`
        <div class="label glass">
          <div class="hdr"><span>VIDRIO · ${this.escHtml(obra.codigo)}</span><strong>${this.escHtml(ab.etiqueta)}</strong></div>
          <div class="mid">
            <div class="info">
              <div class="code">${this.escHtml(ab.composicionVidrio)} (${this.escHtml(ab.anchoMm)}×${this.escHtml(ab.altoMm)} mm)</div>
              <div>Paño acristalado · ${this.escHtml(ab.ubicacionObra || 'General')}</div>
              <div class="sub">QR Escaneo Planta: ABR:${this.escHtml(ab.id.slice(0, 8))}</div>
            </div>
            <img class="qr" src="${qrDataUrl}" alt="QR" />
          </div>
        </div>
      `);
    }

    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas QR ${this.escHtml(obra.codigo)}</title>
    <style>
      body{font-family:system-ui,sans-serif;margin:16px;background:#f3f5f9;}
      .toolbar{margin-bottom:14px;display:flex;gap:10px;align-items:center;}
      .btn{background:#0B6BC2;color:#fff;border:0;padding:8px 14px;border-radius:4px;font-weight:700;cursor:pointer;}
      .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px;}
      .label{background:#fff;border:1.5px solid #181818;border-radius:4px;padding:10px;page-break-inside:avoid;}
      .label.glass{border-style:dashed;border-color:#0B6BC2;}
      .hdr{display:flex;justify-content:space-between;font-size:11px;border-bottom:1px solid #DDE1E6;padding-bottom:4px;margin-bottom:6px;color:#06305C;}
      .mid{display:flex;justify-content:space-between;align-items:center;gap:10px;}
      .code{font-size:15px;font-weight:800;color:#181818;margin-bottom:2px;}
      .info{font-size:11.5px;color:#3E3E3C;line-height:1.35;}
      .sub{font-size:10.5px;color:#706E6B;margin-top:3px;}
      .qr{width:68px;height:68px;flex-shrink:0;}
      @media print {.toolbar{display:none;} body{margin:0;background:#fff;}}
    </style></head><body>
    <div class="toolbar"><button class="btn" onclick="window.print()">Imprimir etiquetas térmicas / A4</button><span>Obra ${this.escHtml(obra.codigo)} — ${this.escHtml(obra.nombreObra)} (${tarjetas.length} etiquetas)</span></div>
    <div class="grid">${tarjetas.join('')}</div></body></html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Post('preview-presupuesto')
  async previewPresupuesto(
    @GetUser() user: User,
    @Body() body: any,
    @Res() res: Response,
  ) {
    const obraVirtual = await this.obrasService.armarObraVirtualExpress(user.companyId!, body || {});
    const empresa = await this.companiesService.miEmpresa(user);
    const membrete = [empresa?.name, empresa?.direccion, empresa?.telefono, empresa?.cuit ? `CUIT ${empresa.cuit}` : '']
      .filter(Boolean)
      .join(' · ');
    const tipo: TipoPdfCarpinteria = body?.tipo === 'pedido-vidrios' ? 'pedido-vidrios' : 'presupuesto';
    const pdf = await this.pdfService.generar(obraVirtual, tipo, membrete || empresa.name);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="Presupuesto-Rapido-${tipo}.pdf"`);
    res.send(pdf);
  }

  @Post('preview-dxf')
  async previewDxf(@GetUser() user: User, @Body() body: any, @Res() res: Response) {
    const obraVirtual = await this.obrasService.armarObraVirtualExpress(user.companyId!, body || {});
    const dxf = generarDxfObra({
      codigoObra: obraVirtual.codigo || 'PRESUPUESTO',
      nombreObra: obraVirtual.nombreObra || 'Presupuesto Express',
      clienteNombre: obraVirtual.clienteNombre,
      aberturas: (obraVirtual.aberturas || []).map((a) => ({
        etiqueta: a.etiqueta,
        ubicacionObra: a.ubicacionObra || undefined,
        tipologia: a.tipologia as any,
        lineaSistema: (a.despieceJson as any)?.personalizacion?.lineaSistema || 'MODENA',
        anchoMm: a.anchoMm,
        altoMm: a.altoMm,
        colorAluminio: a.colorAluminio,
        tipoVidrio: a.tipoVidrio,
        composicionVidrio: a.composicionVidrio,
        conPremarco: a.conPremarco,
        conTravesano: a.conTravesano,
        osciloBatiente: a.osciloBatiente,
      })),
    });
    res.setHeader('Content-Type', 'application/dxf; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Presupuesto-Express.dxf"');
    res.send(dxf);
  }

  @Get(':obraId/dxf')
  async descargarObraDxf(
    @GetUser() user: User,
    @Param('obraId', ParseUUIDPipe) obraId: string,
    @Res() res: Response,
  ) {
    const obra = await this.obrasService.obtenerObra(user.companyId!, obraId);
    const dxf = generarDxfObra({
      codigoObra: obra.codigo,
      nombreObra: obra.nombreObra,
      clienteNombre: obra.clienteNombre,
      aberturas: (obra.aberturas || []).map((a) => ({
        etiqueta: a.etiqueta,
        ubicacionObra: a.ubicacionObra || undefined,
        tipologia: a.tipologia as any,
        lineaSistema: (a.despieceJson as any)?.personalizacion?.lineaSistema || 'MODENA',
        anchoMm: a.anchoMm,
        altoMm: a.altoMm,
        colorAluminio: a.colorAluminio,
        tipoVidrio: a.tipoVidrio,
        composicionVidrio: a.composicionVidrio,
        conPremarco: a.conPremarco,
        conTravesano: a.conTravesano,
        osciloBatiente: a.osciloBatiente,
      })),
    });
    res.setHeader('Content-Type', 'application/dxf; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${obra.codigo}-planos-CAD.dxf"`);
    res.send(dxf);
  }

  @Get(':obraId/:tipo')
  async descargar(
    @GetUser() user: User,
    @Param('obraId', ParseUUIDPipe) obraId: string,
    @Param('tipo') tipo: TipoPdfCarpinteria,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    let obra = await this.obrasService.obtenerObra(user.companyId!, obraId);
    if (tipo === 'orden-corte' && !obra.resumenOptimizacionJson && obra.aberturas?.length) {
      await this.obrasService.optimizarObra(user.companyId!, obraId);
      obra = await this.obrasService.obtenerObra(user.companyId!, obraId);
    }
    const empresa = await this.companiesService.miEmpresa(user);
    const membrete = [empresa?.name, empresa?.direccion, empresa?.telefono, empresa?.cuit ? `CUIT ${empresa.cuit}` : ''].filter(Boolean).join(' · ');
    const pdf = await this.pdfService.generar(obra, tipo, membrete || empresa.name);
    const dispo = download === '1' || download === 'true' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${dispo}; filename="${obra.codigo}-${tipo}.pdf"`);
    res.send(pdf);
  }
}
