var express = require('express');
var router = express.Router();
const Office = require('../models/offices');

/* GET home page. */
router.get('/', async function(req, res, next) {
  let parties = await Office.findAll();
  let code = 200;
  if (parties.length === 0) {
    code = 204;
  }
  res.json({status: code, message: parties });
});

// create a new office
router.post('/', async function(req, res, next) {
  try {
    let office = await Office.create(req.body);
    res.json({status: 201, message: office });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// update a office
router.put('/:id', async function(req, res, next) {
  try {
    let office = await Office.update(req.body, {where: {id: req.params.id}});
    res.json({status: 200, message: office });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// getting a particular office
router.get('/:id', async function(req, res, next) {
  try {
    let office = await Office.findOne({where: {id: req.params.id}});
    if (!office) {
      return res.json({status: 404, message: 'office not found' });
    }
    res.json({status: 200, message: office });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// delete a office
router.delete('/:id', async function(req, res, next) {
  try {
    let office = await Office.destroy({where: {id: req.params.id}});
    res.json({status: 204 });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

module.exports = router;
