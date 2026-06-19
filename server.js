require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');
const { insertUser, getAllUsers } = require('./database');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// GET / — serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// GET /autocomplete — proxy to Smarty Autocomplete Pro (keeps credentials server-side)
app.get('/autocomplete', async (req, res) => {
  const search = (req.query.search || '').trim();
  if (search.length < 2) return res.json({ addresses: [] });

  try {
    const response = await axios.get('https://us-autocomplete-pro.api.smarty.com/lookup', {
      params: {
        'auth-id':    process.env.SMARTY_AUTH_ID,
        'auth-token': process.env.SMARTY_AUTH_TOKEN,
        search,
        max_results:  10,
      },
    });

    const suggestions = response.data.suggestions || [];
    const addresses   = suggestions.map(s => ({
      street: s.street_line + (s.secondary ? ' ' + s.secondary : ''),
      city:   s.city,
      state:  s.state,
      zip:    s.zipcode,
    }));

    console.log('[Smarty AC] Results count:', addresses.length);
    return res.json({ addresses });
  } catch (err) {
    console.error('[Smarty AC] Error:', err.response?.status, err.message);
    return res.json({ addresses: [] });
  }
});

// POST /validate-address
app.post('/validate-address', async (req, res) => {
  const { streetAddress, city, state, ZIPCode } = req.body;

  if (!streetAddress || !city || !state || !ZIPCode) {
    return res.status(400).json({ success: false, error: 'All address fields are required.' });
  }

  console.log('[Smarty] Validating:', streetAddress, city, state, ZIPCode);

  try {
    const response = await axios.get('https://us-street.api.smarty.com/street-address', {
      params: {
        'auth-id':    process.env.SMARTY_AUTH_ID,
        'auth-token': process.env.SMARTY_AUTH_TOKEN,
        street:       streetAddress,
        city,
        state,
        zipcode:      ZIPCode,
        candidates:   1,
      },
    });

    const candidates = response.data;
    console.log('[Smarty] Response:', JSON.stringify(candidates));

    if (!candidates || candidates.length === 0) {
      return res.status(422).json({ success: false, error: 'Address not found, please check and try again.' });
    }

    const match      = candidates[0];
    const components = match.components;

    const uspsAddress = {
      streetAddress: match.delivery_line_1,
      city:          components.city_name,
      state:         components.state_abbreviation,
      ZIPCode:       components.zipcode,
      ZIPPlus4:      components.plus4_code || '',
    };

    const enteredAddress = { streetAddress, city, state, ZIPCode };

    const isSameAddress =
      uspsAddress.streetAddress.toUpperCase() === streetAddress.toUpperCase() &&
      uspsAddress.city.toUpperCase()          === city.toUpperCase() &&
      uspsAddress.state.toUpperCase()         === state.toUpperCase() &&
      uspsAddress.ZIPCode                     === ZIPCode;

    return res.json({ success: true, enteredAddress, uspsAddress, isSameAddress });

  } catch (err) {
    const status    = err.response?.status;
    const smartyMsg = JSON.stringify(err.response?.data);
    console.error('[Smarty] HTTP status :', status);
    console.error('[Smarty] Response body:', smartyMsg);
    console.error('[Smarty] Message      :', err.message);

    if (status === 401 || status === 403) {
      return res.status(500).json({ success: false, error: 'Invalid API credentials.' });
    }
    if (status === 400) {
      return res.status(422).json({ success: false, error: 'Address not found, please check and try again.' });
    }
    if (status === 429) {
      return res.status(429).json({ success: false, error: 'Service busy, please try again in a moment.' });
    }
    if (!err.response) {
      return res.status(503).json({ success: false, error: 'Could not connect to validation service.' });
    }
    return res.status(500).json({ success: false, error: 'Address validation failed. Please try again.' });
  }
});

// POST /save-user
app.post('/save-user', (req, res) => {
  const { name, age, chosenAddress, addressType } = req.body;

  if (!name || age == null || !chosenAddress || !addressType) {
    return res.status(400).json({ success: false, error: 'All fields are required.' });
  }

  try {
    const userId = insertUser(name, Number(age), chosenAddress, addressType);
    console.log('[DB] Saved user id:', userId, 'name:', name, 'type:', addressType);
    return res.json({ success: true, userId, message: 'User saved successfully' });
  } catch (err) {
    console.error('[DB] Insert error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to save user.' });
  }
});

// GET /users
app.get('/users', (req, res) => {
  try {
    return res.json({ success: true, users: getAllUsers() });
  } catch (err) {
    console.error('[DB] Fetch error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch users.' });
  }
});

app.listen(PORT, () => {
  console.log(`[SERVER] Address Validator running at http://localhost:${PORT}`);
});
