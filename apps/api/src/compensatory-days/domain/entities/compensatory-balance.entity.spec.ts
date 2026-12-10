import {
  ConflictDomainError,
  InsufficientBalanceError,
} from '../../../shared/domain/domain.error';
import {
  CompensatoryBalanceEntity,
  CompensatoryWorkRecordEntity,
} from './compensatory.entity';

describe('CompensatoryBalanceEntity & CompensatoryWorkRecordEntity', () => {
  const makeBalance = (available = 2.0) =>
    new CompensatoryBalanceEntity('emp-1', available, 0, 0, 0, available, 1, new Date());

  it('acredita y debita saldo manteniendo invariantes', () => {
    const balance = makeBalance(1.0);
    balance.applyCredit(0.5);
    expect(balance.availableBalance).toBe(1.5);
    expect(balance.totalEarned).toBe(1.5);

    balance.applyDebit(1.0);
    expect(balance.availableBalance).toBe(0.5);
    expect(balance.totalUsed).toBe(1.0);
  });

  it('lanza InsufficientBalanceError si solicita más días de los disponibles', () => {
    const balance = makeBalance(0.5);
    expect(() => balance.applyDebit(1.0)).toThrow(InsufficientBalanceError);
  });

  it('impide anular un registro compensatorio ya consumido parcial o totalmente', () => {
    const record = new CompensatoryWorkRecordEntity(
      'rec-1',
      'emp-1',
      'dept-1',
      new Date('2026-12-05T00:00:00Z'),
      'SATURDAY',
      'FULL_DAY',
      1.0,
      0.5, // ya consumió 0.5
      8,
      'Inventario general',
      'CERTIFIED',
      false,
      null,
      'mgr-1',
      new Date(),
    );

    expect(() => record.markAsVoided('admin-1', 'Error de carga')).toThrow(
      ConflictDomainError,
    );
  });
});
