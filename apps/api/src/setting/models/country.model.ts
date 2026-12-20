import {
  Table,
  Model,
  Column,
  DataType,
  CreatedAt,
  UpdatedAt,
  DeletedAt,
  AllowNull,
  Unique,
} from 'sequelize-typescript';

@Table({
  tableName: 'countries',
  modelName: 'Country',
  timestamps: true,
  paranoid: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  deletedAt: 'deleted_at',
})
export class Country extends Model<Country> {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  declare public id: string;

  @Unique
  @Column
  declare public name: string;

  @Unique
  @Column
  declare public code: string;

  @Column
  declare public dial_code: string;

  @Unique
  @Column
  declare public emoji: string;

  @CreatedAt
  @Column
  declare public created_at: Date;

  @UpdatedAt
  @Column
  declare public updated_at: Date;

  @AllowNull
  @DeletedAt
  @Column(DataType.DATE)
  declare public deleted_at: Date | null;
}
