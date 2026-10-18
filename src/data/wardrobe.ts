export interface ColorDef {
  id: string;
  name: string;
  price: number;
  swatch: string;
}

export const COLORS_SHOP: ColorDef[] = [
  { id: 'color_ginger', name: 'Рыжий', price: 0, swatch: '#f6a03c' },
  { id: 'color_grey', name: 'Серый', price: 10, swatch: '#9aa3ad' },
  { id: 'color_white', name: 'Белый', price: 10, swatch: '#fbfbf8' },
  { id: 'color_black', name: 'Чёрный', price: 15, swatch: '#3d3c44' },
  { id: 'color_cream', name: 'Кремовый', price: 15, swatch: '#f3d9b1' },
  { id: 'color_lilac', name: 'Сиреневый', price: 30, swatch: '#c9a7e8' },
  { id: 'color_pink', name: 'Розовый', price: 30, swatch: '#ffb3c8' },
  { id: 'color_blue', name: 'Голубой', price: 30, swatch: '#8fc9f2' },
];

/** Время начала игры (для напоминания об отдыхе). */
export const session = { start: Date.now(), restShown: false };
