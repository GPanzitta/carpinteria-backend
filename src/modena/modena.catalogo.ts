export type CategoriaPerfilModena =
  | 'MARCO'
  | 'HOJA'
  | 'PARANTE'
  | 'ZOCALO_CABEZAL'
  | 'TRAVESANO'
  | 'CONTRAVIDRIO'
  | 'PREMARCO'
  | 'MOSQUITERO'
  | 'ACOPLE'
  | 'POSTIGON'
  | 'COMPLEMENTO';

export interface PerfilCatalogoItem {
  codigo: string;
  descripcion: string;
  pesoKgMetro: number;
  largoBarraMm: number;
  categoria: CategoriaPerfilModena;
}

export type TipoAccesorioModena =
  | 'BURLETE'
  | 'FELPA'
  | 'ESCUADRA'
  | 'HERRAJE'
  | 'RUEDA'
  | 'FIJACION'
  | 'TAPON'
  | 'POSTIGON';

export interface AccesorioCatalogoItem {
  codigo: string;
  descripcion: string;
  tipo: TipoAccesorioModena;
  unidad: 'unidad' | 'metro' | 'par' | 'kit';
  precioReferenciaArs: number;
}

/**
 * Catálogo técnico oficial Aluar Sistema Módena (extraído de Modena.pdf, págs. 5-6).
 * Pesos expresados en kg/m según tolerancias Aluar; largo estándar de barra 6000 mm.
 */
export const PERFILES_MODENA_OFICIAL: PerfilCatalogoItem[] = [
  { codigo: '5989', descripcion: 'Varilla de accionamiento cierre ventana de abrir y puerta de rebatir', pesoKgMetro: 0.141, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6200', descripcion: 'Umbral y dintel marco ventana y puerta corrediza', pesoKgMetro: 1.266, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6201', descripcion: 'Jambas de marco ventana y puerta corrediza', pesoKgMetro: 0.664, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6203', descripcion: 'Parante lateral hoja vidrio simple ventana y puerta corrediza', pesoKgMetro: 0.651, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6204', descripcion: 'Zócalo y cabezal de hoja vidrio simple ventana y puerta corrediza', pesoKgMetro: 0.721, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6205', descripcion: 'Premarco', pesoKgMetro: 0.410, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6206', descripcion: 'Tapa premarco', pesoKgMetro: 0.181, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6207', descripcion: 'Parante central hoja vidrio simple puerta y ventana corrediza', pesoKgMetro: 0.613, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6208', descripcion: 'Parante central con tirador hoja vidrio simple puerta corrediza', pesoKgMetro: 0.813, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6209', descripcion: 'Zócalo alto hoja vidrio simple puerta corrediza', pesoKgMetro: 1.266, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6210', descripcion: 'Marco ventana de abrir con cámara compensadora', pesoKgMetro: 0.789, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6211', descripcion: 'Hoja ventana de abrir con cámara compensadora', pesoKgMetro: 0.848, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6212', descripcion: 'Contravidrio recto 36 mm (vidrio simple)', pesoKgMetro: 0.316, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6213', descripcion: 'Perfil de acople plano', pesoKgMetro: 0.257, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '6214', descripcion: 'Jambas y cabezal hoja puerta de rebatir', pesoKgMetro: 1.088, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6215', descripcion: 'Hoja ventana de abrir doble contacto / banderola', pesoKgMetro: 0.864, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6216', descripcion: 'Marco vent. abrir D.C. / banderola / puerta rebatir / ventiluz / PF recto', pesoKgMetro: 0.726, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6217', descripcion: 'Contravidrio recto 29 mm (vidrio simple)', pesoKgMetro: 0.294, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6218', descripcion: 'Travesaño hoja puerta de rebatir', pesoKgMetro: 1.150, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6219', descripcion: 'Zócalo hoja puerta de rebatir', pesoKgMetro: 1.647, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6220', descripcion: 'Contravidrio exterior puerta de rebatir (recto)', pesoKgMetro: 0.173, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6221', descripcion: 'Travesaño angosto paño fijo', pesoKgMetro: 0.767, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6222', descripcion: 'Travesaño ancho paño fijo', pesoKgMetro: 0.842, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6223', descripcion: 'Encuentro central ventana de abrir 2 hojas c/ cámara compensadora', pesoKgMetro: 0.918, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6224', descripcion: 'Encuentro central ventana de abrir 2 hojas D.C. / puerta de rebatir / postigón', pesoKgMetro: 0.794, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6225', descripcion: 'Contravidrio recto 22 mm (DVH)', pesoKgMetro: 0.257, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6226', descripcion: 'Contravidrio recto 15 mm (DVH)', pesoKgMetro: 0.211, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6227', descripcion: 'Hoja ventiluz', pesoKgMetro: 0.864, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6228', descripcion: 'Tope mosquitero ventana y puerta corrediza', pesoKgMetro: 0.186, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '6229', descripcion: 'Paño fijo curvo', pesoKgMetro: 0.764, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6230', descripcion: 'Contravidrio curvo 29 mm (vidrio simple)', pesoKgMetro: 0.213, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6231', descripcion: 'Contravidrio curvo 15 mm (DVH)', pesoKgMetro: 0.170, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6232', descripcion: 'Contravidrio curvo 22 mm (DVH)', pesoKgMetro: 0.194, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6233', descripcion: 'Contravidrio curvo 8 mm (DVH)', pesoKgMetro: 0.135, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6234', descripcion: 'Hoja curva ventana de abrir con cámara compensadora', pesoKgMetro: 0.888, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6235', descripcion: 'Hoja curva ventana de abrir D.C. / banderola', pesoKgMetro: 0.902, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6236', descripcion: 'Hoja curva ventiluz', pesoKgMetro: 0.907, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6237', descripcion: 'Contravidrio exterior curvo puerta de rebatir', pesoKgMetro: 0.181, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6238', descripcion: 'Contravidrio recto 8 mm (DVH)', pesoKgMetro: 0.178, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6239', descripcion: 'Travesaño hoja vidrio simple puerta corrediza', pesoKgMetro: 0.705, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6240', descripcion: 'Umbral y dintel marco 3 guías ventana y puerta corrediza', pesoKgMetro: 1.841, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6241', descripcion: 'Jambas marco 3 guías ventana y puerta corrediza', pesoKgMetro: 0.975, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6243', descripcion: 'Guía de cortina común', pesoKgMetro: 0.548, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6244', descripcion: 'Guía de cortina barrio', pesoKgMetro: 0.913, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6245', descripcion: 'Tapa cinta', pesoKgMetro: 0.678, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6246', descripcion: 'Encuentro central 4 hojas ventana y puerta corrediza', pesoKgMetro: 0.292, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6248', descripcion: 'Parante lateral hoja DVH ventana y puerta corrediza', pesoKgMetro: 0.621, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6249', descripcion: 'Zócalo y cabezal hoja DVH ventana y puerta corrediza', pesoKgMetro: 0.689, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6250', descripcion: 'Parante central hoja DVH puerta y ventana corrediza', pesoKgMetro: 0.583, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6251', descripcion: 'Parante central con tirador hoja DVH puerta corrediza', pesoKgMetro: 0.797, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6252', descripcion: 'Zócalo alto hoja DVH puerta corrediza', pesoKgMetro: 1.237, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6253', descripcion: 'Travesaño hoja DVH puerta corrediza', pesoKgMetro: 0.689, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6254', descripcion: 'Bisagra tapa cinta', pesoKgMetro: 0.302, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6255', descripcion: 'Bastidor mosquitero', pesoKgMetro: 0.424, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '6256', descripcion: 'Travesaño mosquitero', pesoKgMetro: 0.508, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '6257', descripcion: 'Contravidrio curvo 36 mm (vidrio simple)', pesoKgMetro: 0.240, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6258', descripcion: 'Hoja ventana proyectante recta', pesoKgMetro: 1.061, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6259', descripcion: 'Marco de ventana proyectante', pesoKgMetro: 0.726, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6260', descripcion: 'Hoja ventana proyectante curva', pesoKgMetro: 1.099, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6261', descripcion: 'Columna de acople reforzada', pesoKgMetro: 1.280, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '6262', descripcion: 'Perfil de acople a 90°', pesoKgMetro: 0.680, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '6263', descripcion: 'Zócalo alto para paño fijo', pesoKgMetro: 1.679, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6264', descripcion: 'Travesaño para paño fijo curvo', pesoKgMetro: 0.713, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6265', descripcion: 'Perfil de acople a 135°', pesoKgMetro: 0.543, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '6266', descripcion: 'Marco vidrio repartido ventana de abrir y paño fijo', pesoKgMetro: 0.383, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6267', descripcion: 'Marco vidrio repartido ventana y puerta corrediza', pesoKgMetro: 0.383, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6268', descripcion: 'Travesaño vidrio repartido ventana y puerta corrediza', pesoKgMetro: 0.429, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6269', descripcion: 'Zócalo bajo para paño fijo', pesoKgMetro: 0.670, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6270', descripcion: 'Travesaño para paño fijo', pesoKgMetro: 0.651, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6271', descripcion: 'Marco puerta vaivén', pesoKgMetro: 0.880, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6272', descripcion: 'Zócalo y dintel de hoja puerta vaivén', pesoKgMetro: 1.156, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6273', descripcion: 'Tapa para marco y hoja puerta vaivén', pesoKgMetro: 0.456, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6274', descripcion: 'Zócalo y travesaño de puerta vaivén', pesoKgMetro: 1.039, largoBarraMm: 6000, categoria: 'TRAVESANO' },
  { codigo: '6275', descripcion: 'Hoja postigón de rebatir', pesoKgMetro: 0.880, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6276', descripcion: 'Travesaño postigón de rebatir', pesoKgMetro: 1.301, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6277', descripcion: 'Tablilla regulable postigón de rebatir', pesoKgMetro: 0.518, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6278', descripcion: 'Compensador corto postigón de rebatir', pesoKgMetro: 0.319, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6279', descripcion: 'Compensador largo postigón de rebatir', pesoKgMetro: 0.392, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6280', descripcion: 'Soporte de compensador postigón de rebatir', pesoKgMetro: 0.367, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6281', descripcion: 'Zócalo alto postigón de rebatir', pesoKgMetro: 1.760, largoBarraMm: 6000, categoria: 'POSTIGON' },
  { codigo: '6282', descripcion: 'Suplemento hoja fija puerta automática', pesoKgMetro: 0.605, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6283', descripcion: 'Suplemento hoja móvil puerta automática', pesoKgMetro: 0.381, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6284', descripcion: 'Tapa lateral hoja puerta automática', pesoKgMetro: 0.257, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6285', descripcion: 'Hoja perimetral puerta automática', pesoKgMetro: 1.040, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6286', descripcion: 'Marco puerta automática', pesoKgMetro: 0.740, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6287', descripcion: 'Guía inferior hoja corrediza puerta automática', pesoKgMetro: 0.173, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6293', descripcion: 'Parante central externo ventana guillotina', pesoKgMetro: 0.724, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6294', descripcion: 'Parante central interno ventana guillotina', pesoKgMetro: 0.724, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6295', descripcion: 'Zócalo y cabezal de hoja ventana guillotina', pesoKgMetro: 0.783, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6296', descripcion: 'Jambas de marco ventana guillotina', pesoKgMetro: 1.636, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6297', descripcion: 'Umbral de marco ventana guillotina', pesoKgMetro: 1.002, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6298', descripcion: 'Dintel de marco ventana guillotina', pesoKgMetro: 1.077, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6299', descripcion: 'Tapa resortes ventana guillotina', pesoKgMetro: 0.119, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6428', descripcion: 'Tablero puerta de rebatir', pesoKgMetro: 0.597, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6900', descripcion: 'Parante lateral hoja ventana guillotina', pesoKgMetro: 0.551, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6901', descripcion: 'Premarco guillotina / 3 guías / corte 45°', pesoKgMetro: 0.710, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6902', descripcion: 'Acople de 45 mm a marco 80 mm', pesoKgMetro: 0.470, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '6903', descripcion: 'Acople marco 80 mm', pesoKgMetro: 0.462, largoBarraMm: 6000, categoria: 'ACOPLE' },
  { codigo: '4148', descripcion: 'Tapa premarco 48 mm', pesoKgMetro: 0.346, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6904', descripcion: 'Parante central reforzado vidrio simple', pesoKgMetro: 1.088, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6905', descripcion: 'Marco corte a 45° 80 mm', pesoKgMetro: 1.318, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6906', descripcion: 'Marco perimetral corrediza 45°', pesoKgMetro: 1.183, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6907', descripcion: 'Complemento parante central corrediza 45°', pesoKgMetro: 0.338, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6908', descripcion: 'Hoja vidrio simple corrediza 45°', pesoKgMetro: 0.894, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6909', descripcion: 'Hoja DVH corrediza 45°', pesoKgMetro: 0.840, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6910', descripcion: 'Parante central reforzado vidrio simple corrediza 45°', pesoKgMetro: 1.183, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6911', descripcion: 'Parante central reforzado DVH corrediza 45°', pesoKgMetro: 1.126, largoBarraMm: 6000, categoria: 'PARANTE' },
];

/**
 * Catálogo oficial de accesorios y herrajes Sistema Módena (Modena.pdf, págs. 28-34).
 */
export const ACCESORIOS_MODENA_OFICIAL: AccesorioCatalogoItem[] = [
  { codigo: 'B9', descripcion: 'Burlete tope mosquitero', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 950 },
  { codigo: 'B29', descripcion: 'Burlete cuña 2 mm', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 890 },
  { codigo: 'B30', descripcion: 'Burlete cuña 3 mm', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 920 },
  { codigo: 'B31', descripcion: 'Burlete cuña 4 mm', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 960 },
  { codigo: 'B52', descripcion: 'Burlete interior doble contacto', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1150 },
  { codigo: 'B57', descripcion: 'Burlete tapa premarco', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1050 },
  { codigo: 'B60', descripcion: 'Burlete "U" para vidrio', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1200 },
  { codigo: 'B66', descripcion: 'Burlete hermeticidad junta abierta', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1350 },
  { codigo: 'B67', descripcion: 'Burlete hermeticidad doble contacto', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1380 },
  { codigo: 'B68', descripcion: 'Burlete exterior para vidrio', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1100 },
  { codigo: 'B69', descripcion: 'Burlete marco-premarco', tipo: 'BURLETE', unidad: 'metro', precioReferenciaArs: 1080 },
  { codigo: 'C4', descripcion: 'Felpa de 5x7 mm con fin-seal', tipo: 'FELPA', unidad: 'metro', precioReferenciaArs: 650 },
  { codigo: 'C8', descripcion: 'Felpa de 5x4 mm con fin-seal', tipo: 'FELPA', unidad: 'metro', precioReferenciaArs: 600 },
  { codigo: 'C14', descripcion: 'Felpa de 7x6 mm con fin-seal', tipo: 'FELPA', unidad: 'metro', precioReferenciaArs: 720 },
  { codigo: 'E68', descripcion: 'Escuadra de armado premarco', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 950 },
  { codigo: 'E69', descripcion: 'Escuadra de armado marcos y hojas 35,6x10,6 mm', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 2450 },
  { codigo: 'E70', descripcion: 'Escuadra hoja puerta de rebatir 36x27 mm', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 3100 },
  { codigo: 'E71', descripcion: 'Escuadra travesaño angosto paño fijo', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 2100 },
  { codigo: 'E72', descripcion: 'Escuadra travesaño ancho paño fijo', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 2250 },
  { codigo: 'E73', descripcion: 'Escuadra de armado mosquitero', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 680 },
  { codigo: 'E93', descripcion: 'Escuadra marco corte a 45°', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 2900 },
  { codigo: 'E97', descripcion: 'Escuadra de armado hoja corrediza 45°', tipo: 'ESCUADRA', unidad: 'unidad', precioReferenciaArs: 2700 },
  { codigo: 'H14', descripcion: 'Cierre banderola Giesse "Rivo" / Tanit "Grisbi"', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 12800 },
  { codigo: 'H36/A', descripcion: 'Bisagra a fricción Securistyle Senator 250 / Cotswold HD10', tipo: 'HERRAJE', unidad: 'par', precioReferenciaArs: 24500 },
  { codigo: 'H36/B', descripcion: 'Bisagra a fricción Securistyle Senator 400 / Cotswold HD16', tipo: 'HERRAJE', unidad: 'par', precioReferenciaArs: 31200 },
  { codigo: 'H42', descripcion: 'Pasador para puerta de rebatir Giesse Supergiap / Savio Chiudo', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 16500 },
  { codigo: 'H45', descripcion: 'Mecanismo básico oscilo-batiente Giesse 4501 / Savio 3000', tipo: 'HERRAJE', unidad: 'kit', precioReferenciaArs: 68500 },
  { codigo: 'H47', descripcion: 'Falleba para ventana de abrir Giesse Prima / Savio Gioconda', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 19400 },
  { codigo: 'H48', descripcion: 'Falleba para ventana de abrir Giesse Euro / Savio Manon', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 18900 },
  { codigo: 'H50', descripcion: 'Manija doble balancín Giesse Masterplast / Savio Manon', tipo: 'HERRAJE', unidad: 'par', precioReferenciaArs: 26800 },
  { codigo: 'H51', descripcion: 'Cerradura cilindro para puerta de rebatir Welka / Facchinetti', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 34500 },
  { codigo: 'H53', descripcion: 'Brazo sostén banderola Giesse Domus / Tanit Attimis', tipo: 'HERRAJE', unidad: 'par', precioReferenciaArs: 14200 },
  { codigo: 'H54', descripcion: 'Cierre lateral para ventana corrediza ATP / Tanit E25', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 7800 },
  { codigo: 'H55', descripcion: 'Cierre lateral para puerta corrediza ATP / Tanit E25', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 9200 },
  { codigo: 'H61', descripcion: 'Bisagra de 2 piezas Giesse Flash / Savio Morsa 2', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 11200 },
  { codigo: 'H62', descripcion: 'Bisagra de 3 piezas Giesse Bridge / Savio Morsa 3', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 16900 },
  { codigo: 'H63', descripcion: 'Brazo de empuje para ventiluz Savio Sintesi', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 15800 },
  { codigo: 'H67', descripcion: 'Falleba para postigón de rebatir Giesse Coupe', tipo: 'POSTIGON', unidad: 'unidad', precioReferenciaArs: 22400 },
  { codigo: 'H68', descripcion: 'Kit de movimiento para postigón de rebatir', tipo: 'POSTIGON', unidad: 'kit', precioReferenciaArs: 29500 },
  { codigo: 'H91', descripcion: 'Aldaba para ventana desplazable Giesse Bravo', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 15400 },
  { codigo: 'H123', descripcion: 'Cierre lateral corrediza 45°', tipo: 'HERRAJE', unidad: 'unidad', precioReferenciaArs: 9800 },
  { codigo: 'R39', descripcion: 'Rueda con rulemán fija (25 kg/rueda - 50 kg hoja)', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 3400 },
  { codigo: 'R40', descripcion: 'Rueda con rulemán regulable (25 kg/rueda - 50 kg hoja)', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 4200 },
  { codigo: 'R41', descripcion: 'Rueda con rulemán fija reforzada (40 kg/rueda - 80 kg hoja)', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 5800 },
  { codigo: 'R42', descripcion: 'Rueda con rulemán regulable reforzada (40 kg/rueda - 80 kg hoja)', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 6900 },
  { codigo: 'R43', descripcion: 'Patín mosquitero', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 950 },
  { codigo: 'R48', descripcion: 'Rueda simple corrediza 45°', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 4500 },
  { codigo: 'R49', descripcion: 'Rueda doble corrediza 45°', tipo: 'RUEDA', unidad: 'unidad', precioReferenciaArs: 7800 },
  { codigo: 'S9', descripcion: 'Grapa de amure', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 620 },
  { codigo: 'T1', descripcion: 'Tornillo armado vent. y puerta corrediza Parker 10x1 1/2"', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 110 },
  { codigo: 'T20', descripcion: 'Tornillo armado puerta de rebatir Parker 12x1 1/2"', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 140 },
  { codigo: 'T87', descripcion: 'Clip tapa premarco', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 190 },
  { codigo: 'T88', descripcion: 'Taco regulador marco-premarco Skatto', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 480 },
  { codigo: 'T89', descripcion: 'Tope guía parante lateral', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 450 },
  { codigo: 'T90', descripcion: 'Tope guía parante central', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 480 },
  { codigo: 'T92', descripcion: 'Junta de estanqueidad marco', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 1350 },
  { codigo: 'T93', descripcion: 'Tapón central cruce de hojas', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 890 },
  { codigo: 'T96', descripcion: 'Clip contravidrios redondeados (cada 150 mm)', tipo: 'FIJACION', unidad: 'unidad', precioReferenciaArs: 210 },
  { codigo: 'T101', descripcion: 'Junta de estanqueidad marco 3 guías', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 1850 },
  { codigo: 'T130', descripcion: 'Boca desagüe caja de agua', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 790 },
  { codigo: 'T131', descripcion: 'Tapa desagote caja de agua', tipo: 'TAPON', unidad: 'unidad', precioReferenciaArs: 520 },
];

export const PERFILES_MAP = new Map(PERFILES_MODENA_OFICIAL.map((p) => [p.codigo, p]));
export const ACCESORIOS_MAP = new Map(ACCESORIOS_MODENA_OFICIAL.map((a) => [a.codigo, a]));
