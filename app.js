const createError = require("http-errors");
const express = require("express");
const session = require("express-session");
const path = require("path");
const cookieParser = require("cookie-parser");
//const logger = require("morgan");
const moment = require("moment");
const expressLayouts = require("express-ejs-layouts");
const flash = require("connect-flash");
const indexRouter = require("./routes/index");
const storeRouter = require("./routes/store");
const nicheRouter = require("./routes/niche");

const app = express();

global.dateView = function (date) {
  return date ? moment(date).format("YYYY-MM-DD hh:mm A") : "";
};

global.syncMessage = "";

// view engine setup
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.set("layout", "layout/layout");
app.set("layout extractScripts", true);
app.use(expressLayouts);

app.use(
  session({
    secret: "nichesession",
    saveUninitialized: true,
    resave: true,
  })
);
//app.use(logger("dev"));
app.use(flash());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

app.use("/", indexRouter);
app.use("/store", storeRouter);
app.use("/niche", nicheRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get("env") === "development" ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render("error", { layout: false });
});

module.exports = app;
