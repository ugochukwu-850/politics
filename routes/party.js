var express = require('express');
var router = express.Router();
const Party = require('../models/party');

/* GET home page. */
router.get('/', async function(req, res, next) {
  let parties = await Party.findAll();
  let code = 200;
  if (parties.length === 0) {
    code = 204;
  }
  res.json({status: code, message: parties });
});

// create a new party
router.post('/', async function(req, res, next) {
  try {
    let party = await Party.create(req.body);
    res.json({status: 201, message: party });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// update a party
router.put('/:id', async function(req, res, next) {
  try {
    let party = await Party.update(req.body, {where: {id: req.params.id}});
    res.json({status: 200, message: party });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// getting a particular party
router.get('/:id', async function(req, res, next) {
  try {
    let party = await Party.findOne({where: {id: req.params.id}});
    if (!party) {
      return res.json({status: 404, message: 'Party not found' });
    }
    res.json({status: 200, message: party });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

// delete a party
router.delete('/:id', async function(req, res, next) {
  try {
    let party = await Party.destroy({where: {id: req.params.id}});
    res.json({status: 204 });
  } catch (error) {
    res.json({status: 400, message: error.message });
  }
});

module.exports = router;
