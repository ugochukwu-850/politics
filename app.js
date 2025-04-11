var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var indexRouter = require('./routes/index');
var partyRouter = require('./routes/party');
var officeRouter = require('./routes/office');
const { stat } = require('fs');

const config = require("dotenv");
config.config();

const {connect} = require('./config/db');
connect();
var app = express();

// configure env 

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use('/', indexRouter);
app.use('/parties', partyRouter);
app.use('/offices', officeRouter);


// sync the database


// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.json({"message": err.message, status: err.status || 500});
});

module.exports = app;
