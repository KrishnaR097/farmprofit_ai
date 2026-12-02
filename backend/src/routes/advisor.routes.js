const express = require('express');
const router = express.Router();
const advisor = require('../services/profitAdvisor.service');

router.get('/options', (req, res) => {
  res.json({ status: 'OK', ...advisor.getOptions() });
});

router.post('/', async (req, res) => {
  try {
    const result = await advisor.recommendCrops(req.body || {});
    res.json({ status: 'OK', ...result });
  } catch (err) {
    console.error('ADVISOR ERROR:', err);
    res.status(500).json({ status: 'ERROR', message: 'Failed to generate crop recommendations', detail: err.message });
  }
});

module.exports = router;