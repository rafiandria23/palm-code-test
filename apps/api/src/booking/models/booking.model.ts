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
import dayjs from 'dayjs';

import { DATE_FORMAT } from '../../common/common.constant';

@Table({
  tableName: 'bookings',
  modelName: 'Booking',
  timestamps: true,
  paranoid: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  deletedAt: 'deleted_at',
})
export class Booking extends Model<Booking> {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  declare public id: string;

  @Column
  declare public name: string;

  @Column
  declare public email: string;

  @Column
  declare public phone: string;

  @Column({
    type: DataType.UUID,
  })
  declare public country_id: string;

  @Column
  declare public surfing_experience: number;

  @Column({
    type: DataType.DATEONLY,
    get(this: Booking) {
      return dayjs(this.getDataValue('date')).format(DATE_FORMAT);
    },
  })
  declare public date: string;

  @Column({
    type: DataType.UUID,
  })
  declare public surfboard_id: string;

  @Unique
  @Column({
    type: DataType.TEXT,
  })
  declare public national_id_photo_file_key: string;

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
