import { CatalogProduct } from '../types';

function parseBrandOptions(raw: string): string[] {
  return raw
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
}

function makeProduct(
  id: string,
  category: string,
  name: string,
  defaultBrand: string,
  format: string
): CatalogProduct {
  const lowerFormat = format.toLowerCase();
  const isWeighable =
    lowerFormat.includes('pesable') ||
    lowerFormat === '1 kg' ||
    lowerFormat.startsWith('1 kg (');

  return {
    id,
    category,
    name,
    defaultBrand,
    brandOptions: parseBrandOptions(defaultBrand),
    format,
    isWeighable,
  };
}

export const CATEGORIES: string[] = [
  'Frutas y Verduras',
  'Carnes y Pescados',
  'Fiambrería y Lácteos',
  'Abarrotes',
  'Harinas y Repostería',
  'Aderezos y Salsas',
  'Panadería y Masas',
  'Lácteos y Refrigerados',
  'Congelados',
  'Bebidas y Licores',
  'Naturales y Snacks',
  'Cuidado Personal',
  'Limpieza y Hogar',
];

export const INITIAL_PRODUCTS: CatalogProduct[] = [
  // Frutas y Verduras (01 - 04)
  makeProduct('01', 'Frutas y Verduras', 'Palta Hass fresca', 'Genérico', '1 kg (pesable)'),
  makeProduct('02', 'Frutas y Verduras', 'Mango fresco', 'Genérico', '1 unidad (~350–450 g)'),
  makeProduct('03', 'Frutas y Verduras', 'Piña fresca unidad', 'Genérico', '1 unidad (calibre 7)'),
  makeProduct('04', 'Frutas y Verduras', 'Plátano verde / barraganete', 'Genérico', '1 kg (pesable)'),

  // Carnes y Pescados (05 - 10)
  makeProduct('05', 'Carnes y Pescados', 'Carne molida vacuno bandeja 7% grasa', 'Genérico / Marca tienda', '500 g'),
  makeProduct('06', 'Carnes y Pescados', 'Carne vacuno posta o ganso', 'Genérico / Marca tienda', '1 kg'),
  makeProduct('07', 'Carnes y Pescados', 'Salmón congelado filete o porciones', 'Genérico / Marca tienda', '1 kg'),
  makeProduct('08', 'Carnes y Pescados', 'Chuletas Centro de cerdo', 'Genérico / Marca tienda', '1 kg'),
  makeProduct('09', 'Carnes y Pescados', 'Pechuga de pollo Fresca', 'Genérico / Marca tienda', '1 kg'),
  makeProduct('10', 'Carnes y Pescados', 'Trutros de pollo entero Fresco', 'Genérico / Marca tienda', '1 kg'),

  // Fiambrería y Lácteos (11 - 16)
  makeProduct('11', 'Fiambrería y Lácteos', 'Queso crema en cajita', 'Cuisine & Co / Philadelphia', '200 g – 226 g'),
  makeProduct('12', 'Fiambrería y Lácteos', 'Queso gouda o mantecoso laminado', 'Calo / Lider / Colun / Soprole / Quilque', '500 g'),
  makeProduct('13', 'Fiambrería y Lácteos', 'Mortadela lisa o jamonada laminada', 'La Crianza / San Jorge', '200 g – 250 g'),
  makeProduct('14', 'Fiambrería y Lácteos', 'Jamón de pierna de cerdo laminado', 'La Crianza / PF / San Jorge', '250 g – 300 g'),
  makeProduct('15', 'Fiambrería y Lácteos', 'Chorizo parrillero / fresco', 'La Crianza', '1 kg (o paquete 500 g–1 kg)'),
  makeProduct('16', 'Fiambrería y Lácteos', 'Salchichas vienesa tradicional', 'La Crianza', 'Paquete 500 g (10 un.)'),

  // Abarrotes (17 - 45)
  makeProduct('17', 'Abarrotes', 'Aceite vegetal de maravilla', 'Marca tienda', '900 mL – 1 L'),
  makeProduct('18', 'Abarrotes', 'Aceite de oliva extra virgen', 'Chef', '1 L'),
  makeProduct('19', 'Abarrotes', 'Arroz grano largo grado 1', 'Banquete', '1 kg'),
  makeProduct('20', 'Abarrotes', 'Atún lomitos en aceite', 'San José / Cuisine & Co', '170 g neto (91–104 g drenado)'),
  makeProduct('21', 'Abarrotes', 'Atún lomitos en agua', 'Cuisine & Co / San José', '170 g neto (91–104 g drenado)'),
  makeProduct('22', 'Abarrotes', 'Jurel al natural en conserva', 'San José / Único', '425 g'),
  makeProduct('23', 'Abarrotes', 'Sal fina de mesa', 'Lobos / Marca tienda', '1 kg'),
  makeProduct('24', 'Abarrotes', 'Quinoa blanca en grano', 'Genérico / Marca tienda', '400 g – 500 g'),
  makeProduct('25', 'Abarrotes', 'Café instantáneo tradicional', 'Nescafé Tradición', '120 g – 170 g'),
  makeProduct('26', 'Abarrotes', 'Café molido tostado', 'Genérico / Marley / Juan Valdez', '250 g'),
  makeProduct('27', 'Abarrotes', 'Té negro en bolsitas', 'Supremo / Lipton / Ceylán', 'Caja 20 – 100 bolsitas'),
  makeProduct('28', 'Abarrotes', 'Infusión de manzanilla en bolsitas', 'Supremo / Cambiaso', 'Caja 20 – 25 bolsitas'),
  makeProduct('29', 'Abarrotes', 'Mermelada de fruta', 'Watts / Cuisine & Co', '250 g – 500 g'),
  makeProduct('30', 'Abarrotes', 'Miel de abejas pura', 'Cuisine & Co / Genérico', '450 g – 500 g'),
  makeProduct('31', 'Abarrotes', 'Avena tradicional en hojuelas', 'Quaker / Selecta / Marca tienda', '500 g – 1 kg'),
  makeProduct('32', 'Abarrotes', 'Cereales para desayuno', "Nestlé / Kellogg's / Marca tienda", '300 g – 500 g'),
  makeProduct('33', 'Abarrotes', 'Porotos / frijoles secos', 'Banquete / Marca tienda', '1 kg'),
  makeProduct('34', 'Abarrotes', 'Garbanzos secos', 'Banquete / Marca tienda', '1 kg'),
  makeProduct('35', 'Abarrotes', 'Lentejas 6 mm', 'Banquete / Marca tienda', '1 kg'),
  makeProduct('36', 'Abarrotes', 'Arvejas secas partidas', 'Banquete / Marca tienda', '1 kg'),
  makeProduct('37', 'Abarrotes', 'Huevos blancos o de color', 'Genérico / Marca tienda', 'Bandeja 12 unidades (docena)'),
  makeProduct('38', 'Abarrotes', 'Ciruelas deshidratadas o uvas pasas', 'Genérico / Marca tienda', '200 g – 250 g'),
  makeProduct('39', 'Abarrotes', 'Fideos largos (spaghetti / tallarines)', 'Carozzi / Lucchetti', '400 g'),
  makeProduct('40', 'Abarrotes', 'Fideos cortos (espirales / corbatas)', 'Carozzi / Lucchetti', '400 g'),
  makeProduct('41', 'Abarrotes', 'Fideos para sopa (cabello de ángel / letras)', 'Carozzi / Lucchetti', '250 g – 400 g'),
  makeProduct('42', 'Abarrotes', 'Galletas dulces surtidas o rellenas', 'Costa / McKay', '140 g – 300 g'),
  makeProduct('43', 'Abarrotes', 'Galletas de soda', 'Costa / McKay', '180 g – 250 g (pack o un.)'),
  makeProduct('44', 'Abarrotes', 'Galletas Crackelet', 'Costa / Alteza', 'Pack 3 un. (~250–255 g)'),
  makeProduct('45', 'Abarrotes', 'Gelatina en polvo sabor fruta', 'Ambrosoli / Carozzi', '65 g – 100 g'),

  // Harinas y Repostería (46 - 52)
  makeProduct('46', 'Harinas y Repostería', 'Harina de maíz precocida', 'Harina P.A.N.', '1 kg'),
  makeProduct('47', 'Harinas y Repostería', 'Harina de trigo integral', 'Selecta / Marca tienda', '1 kg'),
  makeProduct('48', 'Harinas y Repostería', 'Harina de trigo sin polvos (000)', 'Selecta / Marca tienda', '1 kg'),
  makeProduct('49', 'Harinas y Repostería', 'Levadura seca instantánea', 'Lefersa', 'Sobre 10 g – 30 g (o 125 g)'),
  makeProduct('50', 'Harinas y Repostería', 'Sémola de trigo', 'Carozzi / Lucchetti', '250 g – 500 g'),
  makeProduct('51', 'Harinas y Repostería', 'Maicena (fécula de maíz)', 'Duryea / Marca tienda', '200 g – 400 g'),
  makeProduct('52', 'Harinas y Repostería', 'Esencia de vainilla líquida', 'Gourmet / Marco Polo', '60 mL – 100 mL'),

  // Aderezos y Salsas (53 - 58)
  makeProduct('53', 'Aderezos y Salsas', 'Kétchup', 'Heinz / Marca tienda', '500 g – 900 g'),
  makeProduct('54', 'Aderezos y Salsas', 'Mayonesa', "Hellmann's / Kraft / JB", '500 g – 900 g'),
  makeProduct('55', 'Aderezos y Salsas', 'Salsa de soya', 'Gourmet / Marco Polo', '150 mL – 250 mL'),
  makeProduct('56', 'Aderezos y Salsas', 'Salsa de tomate tradicional', 'Pomarola / Carozzi / Malloa', '200 g'),
  makeProduct('57', 'Aderezos y Salsas', 'Salsa Alfredo en sobre o frasco', 'Cuisine & Co / Maggi', '45 g (sobre)'),
  makeProduct('58', 'Aderezos y Salsas', 'Caldo concentrado en cubos o polvo', 'Maggi', 'Caja 8 – 12 cubos'),

  // Panadería y Masas (59 - 62)
  makeProduct('59', 'Panadería y Masas', 'Masa para empanadas (horno o fritura)', 'La Crianza / Marca tienda', 'Paquete 10 – 12 discos'),
  makeProduct('60', 'Panadería y Masas', 'Pan de molde (blanco, integral o linaza)', 'Ideal / Castaño / Marca tienda', '500 g – 600 g'),
  makeProduct('61', 'Panadería y Masas', 'Quequitos o magdalenas (vainilla o rellenas)', 'Marinela / Marca tienda', 'Paquete 6 – 12 unidades'),
  makeProduct('62', 'Panadería y Masas', 'Masa tortillas / fajitas de trigo', 'Tía Rosa / Pancho Villa', 'Paquete 8 – 12 unidades'),

  // Lácteos y Refrigerados (63 - 74)
  makeProduct('63', 'Lácteos y Refrigerados', 'Queso rallado parmesano o reggianito', 'Colun / Soprole', '40 g – 80 g'),
  makeProduct('64', 'Lácteos y Refrigerados', 'Yogurt líquido en botella', 'Colun / Soprole / Quillayes', '900 g – 1 L'),
  makeProduct('65', 'Lácteos y Refrigerados', 'Yogurt batido en pote', 'Colun / Soprole', '120 g – 125 g (o pack)'),
  makeProduct('66', 'Lácteos y Refrigerados', 'Flan postre refrigerado', 'Soprole / Colun', '110 g – 120 g (o pack)'),
  makeProduct('67', 'Lácteos y Refrigerados', 'Mantequilla con sal', 'Soprole / Colun', '250 g'),
  makeProduct('68', 'Lácteos y Refrigerados', 'Bebida vegetal NotMilk', 'NotCo', '1 L'),
  makeProduct('69', 'Lácteos y Refrigerados', 'Manjar tradicional en bolsa', 'Colun', '1 kg'),
  makeProduct('70', 'Lácteos y Refrigerados', 'Leche líquida semidescremada', 'Lonco Leche / Colun / Soprole', '1 L'),
  makeProduct('71', 'Lácteos y Refrigerados', 'Leche líquida semidescremada sin lactosa', 'Cuisine & Co / Colun / Soprole', '1 L'),
  makeProduct('72', 'Lácteos y Refrigerados', 'Leche en polvo entera o descremada', 'Nido / Colun / Svelty', '700 g – 900 g'),
  makeProduct('73', 'Lácteos y Refrigerados', 'Modificador de leche Milo', 'Nestlé', '400 g – 500 g'),
  makeProduct('74', 'Lácteos y Refrigerados', 'Saborizante de leche frutilla', 'Cola Cao / Nesquik / Watts', '200 g – 400 g'),

  // Congelados (75)
  makeProduct('75', 'Congelados', 'Nuggets de pollo congelados', 'Super Pollo / Sadia / Agrosuper', '300 g – 500 g'),

  // Bebidas y Licores (76 - 78)
  makeProduct('76', 'Bebidas y Licores', 'Vino tinto o blanco reserva', 'Casillero del Diablo / Santa Rita', 'Botella 750 mL'),
  makeProduct('77', 'Bebidas y Licores', 'Cerveza lata o botella', 'Kunstmann / Austral / Royal', 'Lata 355–470 mL (o pack)'),
  makeProduct('78', 'Bebidas y Licores', 'Bebida Coca-Cola Original', 'Coca-Cola', '1,5 L – 3 L'),

  // Naturales y Snacks (79 - 84)
  makeProduct('79', 'Naturales y Snacks', 'Maíz para crispetas / cabritas', 'Marca tienda / Genérico', '400 g – 500 g'),
  makeProduct('80', 'Naturales y Snacks', 'Salvado de trigo', 'Marca tienda / Genérico', '250 g – 500 g'),
  makeProduct('81', 'Naturales y Snacks', 'Salvado de avena', 'Quaker / Marca tienda', '250 g – 500 g'),
  makeProduct('82', 'Naturales y Snacks', 'Maní salado tostado', 'Evercrisp / Marco Polo', '150 g – 300 g'),
  makeProduct('83', 'Naturales y Snacks', 'Papas fritas en bolsa', "Lay's / Kryzpo / Marca tienda", '130 g – 230 g'),
  makeProduct('84', 'Naturales y Snacks', 'Snack de maíz sabor queso (Cheetos)', 'Evercrisp', '100 g – 150 g'),

  // Cuidado Personal (85 - 97)
  makeProduct('85', 'Cuidado Personal', 'Acondicionador capilar', 'Sedal / Pantene / Dove', '300 mL – 400 mL'),
  makeProduct('86', 'Cuidado Personal', 'Shampoo capilar', 'Sedal / Pantene / Dove', '300 mL – 400 mL'),
  makeProduct('87', 'Cuidado Personal', 'Enjuague bucal', 'Listerine / Colgate', '250 mL – 500 mL'),
  makeProduct('88', 'Cuidado Personal', 'Pasta / crema dental', 'Colgate / Pepsodent / Aquafresh', '75 mL – 100 mL (90–140 g)'),
  makeProduct('89', 'Cuidado Personal', 'Crema para peinar', 'Sedal / Pantene / Elvive', '250 mL – 300 mL'),
  makeProduct('90', 'Cuidado Personal', 'Desodorante corporal', 'Rexona / Dove / Nivea', 'Aerosol 150 mL o Roll-on 50 mL'),
  makeProduct('91', 'Cuidado Personal', 'Jabón en barra corporal', 'Dove / Lux / Le Sancy / Natural', '90 g – 125 g (un. o pack 3)'),
  makeProduct('92', 'Cuidado Personal', 'Jabón líquido de manos', "Familand / Simond's / Marca tienda", '300 mL – 1 L (repuesto)'),
  makeProduct('93', 'Cuidado Personal', 'Protectores diarios femeninos', 'Nosotras / Kotex / Ladysoft', 'Caja 20 – 50 unidades'),
  makeProduct('94', 'Cuidado Personal', 'Seda / hilo dental', 'Colgate / Oral-B', '25 m – 50 m'),
  makeProduct('95', 'Cuidado Personal', 'Talco desodorante para pies', 'Brooks / Rexona / Efficient', '100 g – 200 g'),
  makeProduct('96', 'Cuidado Personal', 'Toallas higiénicas femeninas', 'Nosotras / Kotex / Ladysoft', 'Paquete 8 – 16 unidades'),
  makeProduct('97', 'Cuidado Personal', 'Algodón hidrófilo (motas o rollo)', "Simond's / Marca tienda", '50 g – 100 g'),

  // Limpieza y Hogar (98 - 117)
  makeProduct('98', 'Limpieza y Hogar', 'Esponja brillo dorado', 'Virutex / Scotch-Brite', 'Pack 2 – 3 unidades'),
  makeProduct('99', 'Limpieza y Hogar', 'Esponjas multiuso para platos', 'Virutex / Scotch-Brite', 'Pack 2 – 3 unidades'),
  makeProduct('100', 'Limpieza y Hogar', 'Bolsas de basura medianas 50x60 cm', 'Virutex / Superior / Marca tienda', 'Rollo 10 – 20 bolsas'),
  makeProduct('101', 'Limpieza y Hogar', 'Bolsas de basura grandes (70x90 / 80x110 cm)', 'Virutex / Superior / Marca tienda', 'Rollo 10 bolsas'),
  makeProduct('102', 'Limpieza y Hogar', 'Cloro gel desinfectante', 'Clorinda / Virutex / Marca tienda', '900 mL – 1 L'),
  makeProduct('103', 'Limpieza y Hogar', 'Cloro líquido tradicional', 'Clorinda / Marca tienda', '1 L – 2 L'),
  makeProduct('104', 'Limpieza y Hogar', 'Desinfectante para frutas y verduras', 'Clorinda / Marca tienda', '250 mL – 500 mL'),
  makeProduct('105', 'Limpieza y Hogar', 'Jabón en barra para lavar ropa', 'Popeye / Gringo', 'Barra 150 g – 200 g'),
  makeProduct('106', 'Limpieza y Hogar', 'Detergente líquido para ropa', 'Omo / Ariel / Drive / Marca tienda', '1,8 L – 3 L'),
  makeProduct('107', 'Limpieza y Hogar', 'Detergente económico en polvo o líquido', 'Ace / Rinso / Marca tienda', '800 g – 1 kg (o 1–2 L)'),
  makeProduct('108', 'Limpieza y Hogar', 'Lavaloza líquido para platos', 'Quix / Virginia / Marca tienda', '750 mL – 1,2 L'),
  makeProduct('109', 'Limpieza y Hogar', 'Limpiador líquido para pisos', 'Poett / Lysoform / Virginia', '900 mL – 1,8 L'),
  makeProduct('110', 'Limpieza y Hogar', 'Servilletas de papel mesa', 'Favorita / Elite / Nova', 'Paquete 100 unidades'),
  makeProduct('111', 'Limpieza y Hogar', 'Papel higiénico doble hoja', 'Elite / Confort / Noble', 'Pack 4, 8 o 12 rollos (25–30 m)'),
  makeProduct('112', 'Limpieza y Hogar', 'Suavizante para ropa', 'Soft / Downy / Comfort', '900 mL – 1,5 L'),
  makeProduct('113', 'Limpieza y Hogar', 'Toalla de papel absorbente cocina', 'Nova / Elite', 'Rollo 180 hojas (o pack 2–3)'),
  makeProduct('114', 'Limpieza y Hogar', 'Limpiavidrios líquido gatillo o recarga', 'Virginia / Glassex / Marca tienda', '500 mL – 900 mL'),
  makeProduct('115', 'Limpieza y Hogar', 'Desengrasante cocina gatillo o recarga', 'Cif / Mr. Músculo / Virginia', '500 mL – 750 mL'),
  makeProduct('116', 'Limpieza y Hogar', 'Quitamanchas ropa Vanish', 'Vanish', '450 g (polvo) o 900 mL (líquido)'),
  makeProduct('117', 'Limpieza y Hogar', 'Limpiador en crema multiuso', 'Cif / Virutex', '750 g'),
];
