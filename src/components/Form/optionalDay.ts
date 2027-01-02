import * as z from 'zod';
import { isDay } from '../../utils/dayRange';

/** Una fecha a medio escribir: el navegador la informa vacía, como si se la hubiera borrado. */
export const INCOMPLETE_DAY = 'incompleta';

/** Para un `DayField`: un día real o nada. */
export const optionalDay = z.string().refine((day) => day === '' || isDay(day));
