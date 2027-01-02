import { clients } from './texts/clients';
import { common } from './texts/common';
import { dashboard } from './texts/dashboard';
import { errors } from './texts/errors';
import { forbidden } from './texts/forbidden';
import { inventory } from './texts/inventory';
import { login } from './texts/login';
import { notFound } from './texts/notFound';
import { orders } from './texts/orders';
import { users } from './texts/users';

/** Un archivo por sección, con sus idiomas juntos. Si falta un texto en un idioma, no compila. */
export const dictionaries = { clients, common, dashboard, errors, forbidden, inventory, login, notFound, orders, users };

export type Section = keyof typeof dictionaries;
