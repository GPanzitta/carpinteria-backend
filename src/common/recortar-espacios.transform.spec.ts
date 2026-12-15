import { plainToInstance } from 'class-transformer';
import { recortarEspacios } from './recortar-espacios.transform';
import { CreateCustomerDto } from '../customers/dto/create-customer.dto';

/**
 * Un nombre cargado como «Juan » (espacio final) o «Juan  Perez» (doble
 * espacio) rompe la búsqueda por nombre completo y ensucia todo lo que se
 * imprime. Se limpia al entrar, en el DTO, así vale para alta, edición y
 * alta masiva sin que cada servicio se acuerde.
 */
describe('recortarEspacios', () => {
  it('recorta los bordes y colapsa los espacios internos repetidos', () => {
    expect(recortarEspacios('  Juan   Perez ')).toBe('Juan Perez');
    expect(recortarEspacios('\tRivadavia \n 1234')).toBe('Rivadavia 1234');
  });

  it('deja pasar lo que no es texto', () => {
    expect(recortarEspacios(null)).toBeNull();
    expect(recortarEspacios(undefined)).toBeUndefined();
    expect(recortarEspacios(42 as unknown as string)).toBe(42);
  });
});

describe('CreateCustomerDto', () => {
  it('recorta nombre, apellido, contacto, correo, teléfonos, documento, dirección y ciudad al transformar', () => {
    const dto = plainToInstance(CreateCustomerDto, {
      nombre: ' Juan ', apellido: ' Pérez  Gómez ', email: ' juan@mail.com ', telefono: ' 11 5566-7788 ',
      telefono_alternativo: ' 1144000000 ', documento: ' 30111222 ', direccion_principal: ' Rivadavia   1234 ',
      ciudad: ' Quilmes ', contacto: ' Ana ', notas: ' sin tocar   por dentro ',
    });
    expect(dto.nombre).toBe('Juan');
    expect(dto.apellido).toBe('Pérez Gómez');
    expect(dto.email).toBe('juan@mail.com');
    expect(dto.telefono).toBe('11 5566-7788');
    expect(dto.telefono_alternativo).toBe('1144000000');
    expect(dto.documento).toBe('30111222');
    expect(dto.direccion_principal).toBe('Rivadavia 1234');
    expect(dto.ciudad).toBe('Quilmes');
    expect(dto.contacto).toBe('Ana');
    // Las notas son texto libre: sólo los bordes.
    expect(dto.notas).toBe('sin tocar   por dentro');
  });
});
