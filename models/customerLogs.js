"use strict";
module.exports = (sequelize, DataTypes) => {
  var customerLog = sequelize.define(
    "customerLog",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      storeId: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      type: {
        type: DataTypes.STRING,
      },
      storecustomerId: {
        type: DataTypes.INTEGER,
      },
      status: {
        type: DataTypes.STRING,
      },
      data: {
        type: DataTypes.STRING,
      },
      company_number_code: {
        type: DataTypes.STRING,
      },
      nuCustomerId: {
        type: DataTypes.STRING,
      },
      msg: {
        type: DataTypes.STRING,
      },
      name: {
        type: DataTypes.STRING,
      },
      email: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "customer_logs",
    }
  );

  customerLog.associate = function (models) {
    customerLog.belongsTo(models.store);
    // customerLog.belongsTo(models.storeCustomer);
    // models.store.hasMany(customerLog);
  };

  return customerLog;
};
