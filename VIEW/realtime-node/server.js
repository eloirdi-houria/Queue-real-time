import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

/**
 * Endpoint d'impression locale (simulation imprimante thermique) ex: Borne tactile.
 */
app.post('/print', (req, res) => {
  const { ticketNumber, patientLabel, createdAt } = req.body;

  if (!ticketNumber) {
    return res.status(400).json({ success: false, message: 'Numéro de ticket manquant.' });
  }

  console.log('==============================');
  console.log('      TICKET DE PASSAGE       ');
  console.log(`      N° : ${ticketNumber}    `);
  console.log(`      ${patientLabel}         `);
  console.log(`      Heure : ${createdAt}    `);
  console.log('==============================');

  return res.json({ success: true, message: 'Ticket imprimé avec succès.' });
});

app.listen(PORT, () => {
  console.log(`Print microservice running on http://localhost:${PORT}`);
});