import { NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BooksService } from './books.service.js';

describe('BooksService', () => {
  const transactionClient = {
    book: {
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
    book: mocks,
  } as unknown as PrismaService;
  const service = new BooksService(prisma);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns a transactionally paginated list with prices as numbers', async () => {
    transactionClient.book.count.mockResolvedValue(6);
    transactionClient.book.findMany.mockResolvedValue([
      {
        id: 1,
        title: 'Test',
        author: 'Author',
        category: 'programming',
        price: new Prisma.Decimal('320.50'),
        year: 2567,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        isbn: null,
        stock: 2,
      },
    ]);

    const result = await service.findAll({
      category: 'programming',
      page: 2,
      limit: 5,
    });

    expect(transactionClient.book.findMany).toHaveBeenCalledWith({
      where: { category: 'programming' },
      skip: 5,
      take: 5,
      orderBy: { id: 'asc' },
    });
    expect(result.data[0].price).toBe(320.5);
    expect(result.meta).toEqual({
      page: 2,
      limit: 5,
      total: 6,
      totalPages: 2,
    });
  });

  it('maps duplicate ISBN errors to 409 with an ISBN field error', async () => {
    mocks.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['isbn'] },
      }),
    );

    await expect(
      service.create({
        title: 'Test',
        author: 'Author',
        category: 'programming',
        price: 10,
        year: 2567,
        isbn: '9780000000000',
      }),
    ).rejects.toMatchObject({
      status: 409,
      response: {
        errors: [{ field: 'isbn' }],
      },
    });
  });

  it('maps Prisma not-found errors to the existing 404 behavior', async () => {
    mocks.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '7.10.1',
      }),
    );

    await expect(
      service.update(99, { title: 'Updated' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps values rejected by the database to 400', async () => {
    mocks.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Value too long', {
        code: 'P2000',
        clientVersion: '7.10.1',
        meta: { column_name: 'title' },
      }),
    );

    await expect(
      service.create({
        title: 'Test',
        author: 'Author',
        category: 'programming',
        price: 10,
        year: 2567,
      }),
    ).rejects.toMatchObject({
      status: 400,
      response: {
        errors: [{ field: 'title' }],
      },
    });
  });
});
