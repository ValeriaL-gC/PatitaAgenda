import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { createApp } from './app.js';

const mongoUri = process.env.MONGO_URI ?? 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME ?? 'veterinaria';

const client = new MongoClient(mongoUri);
await client.connect();
const db = client.db(dbName);

const port = Number(process.env.PORT ?? 3000);
const app = createApp(db);
const server = app.listen(port, () => {
    console.log(`API disponible en http://localhost:${port}`);
});

async function shutdown(signal) {
    console.log(`Señal ${signal} recibida; cerrando servidor y conexiones.`);
    server.close(async () => {
        await client.close();
        process.exit(0);
    });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
