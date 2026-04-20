'use strict';

const express = require('express');
const router  = express.Router();

router.use('/reps',     require('./reps'));
router.use('/diets',    require('./diets'));
router.use('/routines', require('./routines'));
router.use('/progress', require('./progress'));

module.exports = router;
