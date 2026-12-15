import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';
import { User } from '../auth/entities/user.entity';
import { ActualizarEmpresaDto, MarcarPrimerosPasosDto } from './dto/actualizar-empresa.dto';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
  ) {}

  async miEmpresa(user: User) {
    if (!user.companyId) {
      throw new NotFoundException('El usuario no tiene empresa asignada.');
    }
    const emp = await this.companyRepo.findOne({ where: { id: user.companyId } });
    if (!emp) throw new NotFoundException('Empresa no encontrada.');
    return emp;
  }

  async primerosPasos(user: User) {
    const emp = await this.miEmpresa(user);
    return {
      empresaConfigurada: Boolean(emp.name && (emp.direccion || emp.telefono)),
      primeros_pasos_cerrado: Boolean((emp as any).primeros_pasos_cerrado),
    };
  }

  async marcarPrimerosPasos(user: User, dto: MarcarPrimerosPasosDto) {
    const emp = await this.miEmpresa(user);
    if (dto.primeros_pasos_cerrado !== undefined) {
      (emp as any).primeros_pasos_cerrado = dto.primeros_pasos_cerrado;
      await this.companyRepo.save(emp);
    }
    return emp;
  }

  async actualizar(user: User, dto: ActualizarEmpresaDto) {
    const emp = await this.miEmpresa(user);
    Object.assign(emp, dto);
    return this.companyRepo.save(emp);
  }

  obtenerPorId(companyId: string) {
    return this.companyRepo.findOne({ where: { id: companyId } });
  }
}
