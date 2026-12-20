'use strict';

// Tables that the API once created at startup lack these constraints. Setting
// them again on tables created by the earlier migrations changes nothing.
const columns = {
  countries: ['name', 'code', 'dial_code', 'emoji'],
  surfboards: ['name'],
  users: ['first_name', 'email'],
  user_passwords: ['user_id', 'hash'],
  bookings: [
    'name',
    'email',
    'phone',
    'country_id',
    'surfing_experience',
    'date',
    'surfboard_id',
    'national_id_photo_file_key',
  ],
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const [table, names] of Object.entries(columns)) {
        const changes = [...names, 'created_at', 'updated_at'].map(
          (name) => `ALTER COLUMN "${name}" SET NOT NULL`,
        );

        await queryInterface.sequelize.query(
          `ALTER TABLE "${table}" ${changes.join(', ')}`,
          { transaction },
        );
      }
    });
  },

  async down() {
    // Nothing to undo: the earlier migrations already define these constraints.
  },
};
