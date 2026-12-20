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
  tableName: 'users',
  modelName: 'User',
  timestamps: true,
  paranoid: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  deletedAt: 'deleted_at',
})
export class User extends Model<User> {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  declare public id: string;

  @Column
  declare public first_name: string;

  @AllowNull
  @Column(DataType.STRING)
  declare public last_name: string | null;

  @Unique
  @Column
  declare public email: string;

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
