"use strict";
module.exports = (sequelize, DataTypes) => {
  var Model = sequelize.define(
    "server",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      url: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
          customValidator(value, next) {
            var reg = /^(?:http(s)?:\/\/)?[\w.-]+(?:\.[\w\.-]+)+[\w\-\._~:/?#[\]@!\$&'\(\)\*\+,;=.]+$/gm;

            if (value && reg.test(value) === false) {
              return next("Please enter a valid url");
              next();
            } else {
              next();
            }
          },
        },
      },
      username: {
        type: DataTypes.STRING,
      },
      password: {
        type: DataTypes.STRING,
      },
      variant: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
      },
    },
    {
      tableName: "niche_servers",
    }
  );

  return Model;
};
