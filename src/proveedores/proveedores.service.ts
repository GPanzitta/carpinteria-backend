import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Proveedor } from './entities/proveedore.entity';

@Injectable()
export class ProveedoresService {
  constructor(
    @InjectRepository(Proveedor)
    private readonly repo: Repository<Proveedor>,
  ) {}

  findAll() {
    return this.repo.find({ where: { activo: true }, order: { nombre: 'ASC' } });
  }

  async findOne(id: string) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Proveedor no encontrado');
    return p;
  }

  async ficha(id: string) {
    const proveedor = await this.findOne(id);
    return { proveedor, ordenesCompra: [] };
  }

  async create(dto: Partial<Proveedor>) {
    const p = this.repo.create({ ...dto, created_at: new Date(), activo: true });
    return this.repo.save(p);
  }

  async update(id: string, dto: Partial<Proveedor>) {
    const p = await this.findOne(id);
    Object.assign(p, dto, { updated_at: new Date() });
    return this.repo.save(p);
  }

  async remove(id: string) {
    const p = await this.findOne(id);
    p.activo = false;
    return this.repo.save(p);
  }
}
