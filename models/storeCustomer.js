"use strict";
module.exports = (sequelize, DataTypes) => {
  var storeCustomer = sequelize.define(
    "storeCustomer",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      storeId: {
        type: DataTypes.INTEGER,
      },
      nuOrderCompanyId: {
        type: DataTypes.INTEGER,
      },
      nuOrderCustomerId: {
        type: DataTypes.INTEGER,
      },
      customer_email: {
        type: DataTypes.STRING,
      },
      company_number_code: {
        type: DataTypes.STRING,
      },
      name: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "store_customers",
    }
  );
  storeCustomer.associate = function (models) {
    storeCustomer.belongsTo(models.store);
    models.store.hasMany(storeCustomer);
  };

  return storeCustomer;
};
