import { NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsService', () => {
  const transactionClient = {
    booking: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
  };
  const transaction = vi.fn(
    <T>(callback: (client: typeof transactionClient) => Promise<T>) =>
      callback(transactionClient),
  );
  const mocks = {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const prisma = {
    $transaction: transaction,
    $queryRaw: vi.fn(),
    booking: mocks,
  } as unknown as PrismaService;
  const service = new BookingsService(prisma);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters and paginates bookings in one transaction', async () => {
    transactionClient.booking.count.mockResolvedValue(1);
    transactionClient.booking.findMany.mockResolvedValue([
      {
        id: 1,
        room: 'R301',
        bookingCode: 'BK-00001',
        bookedBy: 'สมชาย ใจดี',
        date: '2026-12-08',
        startHour: 9,
        hours: 2,
      },
    ]);

    const result = await service.findAll({
      room: 'R301',
      date: '2026-12-08',
      page: 1,
      limit: 5,
    });

    expect(transactionClient.booking.findMany).toHaveBeenCalledWith({
      where: { room: 'R301', date: '2026-12-08' },
      skip: 0,
      take: 5,
      orderBy: { id: 'asc' },
    });
    expect(result.data[0].bookingCode).toBe('BK-00001');
    expect(result.meta.total).toBe(1);
  });

  it('maps duplicate booking codes to 409', async () => {
    mocks.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['bookingCode'] },
      }),
    );

    await expect(
      service.create({
        room: 'R301',
        bookingCode: 'BK-00001',
        bookedBy: 'สมชาย ใจดี',
        date: '2026-12-08',
        startHour: 9,
        hours: 2,
      }),
    ).rejects.toMatchObject({
      status: 409,
      response: {
        errors: [{ field: 'bookingCode' }],
      },
    });
  });

  it('maps missing updates to 404', async () => {
    mocks.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '7.10.1',
      }),
    );

    await expect(
      service.update(99, { bookedBy: 'ผู้ทดสอบ' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
