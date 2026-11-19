const express = require('express');
const cors = require('cors');

const app = express();


app.use(cors());
app.use(express.json());

app.get('/api/v1', (req, res) => {
    res.json({status: 'ok', pesan: 'Backend berjalan lancar'})
});


module.exports = app;