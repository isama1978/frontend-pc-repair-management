import * as z from 'zod';

/** Largos máximos de la API. */
export const EQUIPMENT_MAX: Record<string, number | undefined> = {
  equipmentType: 50,
  brand: 50,
  model: 50,
  serialNumber: 100,
};

/** Lo que se carga al recibir el equipo y se puede corregir después. */
export const equipmentShape = {
  equipmentType: z.string().trim().min(1).max(50),
  brand: z.string().trim().min(1).max(50),
  model: z.string().trim().max(50),
  serialNumber: z.string().trim().max(100),
  aestheticCondition: z.string().trim(),
};
