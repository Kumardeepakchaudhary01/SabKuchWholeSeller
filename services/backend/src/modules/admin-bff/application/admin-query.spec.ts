import { parseAdminListQuery } from './admin-query';

describe('parseAdminListQuery', () => {
  it('defaults Admin page size to 50 and accepts an allow-listed sort', () => {
    expect(parseAdminListQuery({}, ['createdAt'])).toEqual({
      pageSize: 50,
      cursor: null,
      sort: null,
    });
    expect(parseAdminListQuery({ pageSize: 200, sort: 'createdAt' }, ['createdAt']).pageSize).toBe(
      200,
    );
  });

  it('rejects oversized pages, malformed cursors and unknown sort fields', () => {
    expect(() => parseAdminListQuery({ pageSize: 201 }, [])).toThrow(/validated/);
    expect(() => parseAdminListQuery({ cursor: 'bad cursor' }, [])).toThrow(/validated/);
    expect(() => parseAdminListQuery({ sort: 'password' }, ['createdAt'])).toThrow(/validated/);
  });
});
