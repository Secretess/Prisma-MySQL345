import { BookIdSchema, CreateBookSchema } from './book.schema.js';

describe('Book request schemas', () => {
  const book = {
    title: 'Test',
    author: 'Author',
    category: 'programming',
    price: 12,
    year: 2567,
  };

  it('preserves the integer price rule and validates optional ISBN and stock', () => {
    expect(CreateBookSchema.safeParse(book).success).toBe(true);
    expect(CreateBookSchema.safeParse({ ...book, price: 12.5 }).success).toBe(
      false,
    );
    expect(
      CreateBookSchema.safeParse({
        ...book,
        isbn: '978000000000000000',
      }).success,
    ).toBe(false);
    expect(
      CreateBookSchema.safeParse({
        ...book,
        stock: 2_147_483_648,
      }).success,
    ).toBe(false);
  });

  it('validates IDs using the MySQL INT range', () => {
    expect(BookIdSchema.safeParse({ id: '12' }).data).toEqual({ id: 12 });
    expect(BookIdSchema.safeParse({ id: 'abc' }).success).toBe(false);
    expect(BookIdSchema.safeParse({ id: '2147483648' }).success).toBe(false);
  });
});
