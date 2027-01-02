const es = {
  search: 'Nombre o DNI',
  searchHelp: 'Parte del nombre, o el DNI completo.',
  matches: 'Clientes encontrados',
  dni: 'DNI',
  phoneShort: 'Tel.',
  noPhone: 'Sin teléfono',
  noMatches: 'Ningún cliente coincide.',
  checkAccents: 'Revisá los acentos: "Gomez" no encuentra a "Gómez". El DNI va completo.',
  moreMatches: 'Hay más clientes: escribí más del nombre, o el DNI.',
};

const en: typeof es = {
  search: 'Name or ID (DNI)',
  searchHelp: 'Part of the name, or the full ID.',
  matches: 'Clients found',
  dni: 'DNI',
  phoneShort: 'Tel.',
  noPhone: 'No phone',
  noMatches: 'No clients match.',
  checkAccents: 'Check the accents: "Gomez" does not find "Gómez". The ID must be complete.',
  moreMatches: 'There are more clients: type more of the name, or the ID.',
};

export const clients = { es, en };
