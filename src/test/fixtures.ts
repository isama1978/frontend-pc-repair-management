import type { LoginResponse, User } from '../features/auth/types';
import type { Client } from '../features/clients/types';
import type { InventoryItem } from '../features/inventory/types';
import type { OrderDetail } from '../features/work-orders/types';

export const tech: User = {
  id: 'b13a0f4b-5632-4ac7-9fd1-491893c7735e',
  email: 'tech@example.com',
  fullName: 'Lucía Técnica',
  role: 'TECH',
  isActive: true,
  createdAt: '2026-12-31T23:11:20.186Z',
};

export const admin: User = {
  ...tech,
  id: 'a7faa62c-ac6c-43cf-bf9e-0437c115188e',
  email: 'admin@example.com',
  fullName: 'Ada Administradora',
  role: 'ADMIN',
};

export const sessionOf = (user: User, access_token = 'token-1'): LoginResponse => ({
  access_token,
  user,
});

export const buildClient = (changes: Partial<Client> = {}): Client => ({
  id: '0900cea6-544b-4f17-8c59-5fa83ce58242',
  dni: '30111222',
  fullname: 'Clara Gómez',
  phone: '11 5555-0101',
  email: null,
  address: null,
  notes: null,
  ...changes,
});

export const buildItem = (changes: Partial<InventoryItem> = {}): InventoryItem => ({
  id: '5d0c8f0e-3b0a-4f58-9c55-7b6f0a1d2c11',
  sku: 'SSD-480',
  nameKey: 'Disco SSD 480 GB',
  category: 'Almacenamiento',
  stock: 5,
  unitPrice: 35.5,
  minStockAlert: 2,
  isLowStock: false,
  isActive: true,
  updatedAt: '2026-12-31T23:11:20.186Z',
  ...changes,
});

export const buildOrder = (changes: Partial<OrderDetail> = {}): OrderDetail => ({
  id: 'af71f56f-8b99-41e5-b14e-89a6cefe80d5',
  folio: 128,
  status: 'REPARANDO',
  client: { id: '0900cea6-544b-4f17-8c59-5fa83ce58242', fullName: 'Clara Gómez' },
  technician: { id: tech.id, fullName: tech.fullName },
  equipmentType: 'Laptop',
  brand: 'Dell',
  model: 'Latitude 5420',
  serialNumber: 'SN-1',
  aestheticCondition: null,
  reportedFailure: 'La batería dura menos de una hora',
  technicalDiagnosis: 'Batería agotada',
  laborCost: 60,
  totalAmount: 130,
  createdAt: '2026-12-31T23:11:23.993Z',
  updatedAt: '2026-12-31T23:11:24.795Z',
  deliveryDate: null,
  deliveredAt: null,
  cancellationReason: null,
  parts: [
    {
      id: '2b885f0d-abc8-4e77-a5d7-23e7094bd4f2',
      partId: 'dc8f7869-e2d7-476a-928a-37436a3de2c4',
      partName: 'Batería Dell',
      quantity: 1,
      unitPrice: 70,
      subtotal: 70,
    },
  ],
  ...changes,
});
