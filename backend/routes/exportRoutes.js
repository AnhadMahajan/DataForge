/**
 * DataForge — Data Export Routes
 * Architecture: MVC Route Layer
 */

import express from 'express';
import {
  getAuditLogs,
  exportCsv,
  exportJson,
  exportSql,
} from '../controllers/exportController.js';

const router = express.Router();

export function getExportMetadata(_req, res) {
  res.status(200).json({
    service: 'DataForge Multi-Format Export Engine',
    version: '2.1.0',
    dialects: ['postgresql'],
    formats: [
      {
        format: 'csv',
        endpoint: '/api/export/csv',
        method: 'POST',
        specification: 'RFC-4180',
        contentType: 'text/csv; charset=utf-8',
        description: 'Converts headers and 2D data matrix into standard CSV with strict quote and delimiter escaping.',
      },
      {
        format: 'json',
        endpoint: '/api/export/json',
        method: 'POST',
        specification: 'ECMA-404 JSON (Structured / Records)',
        contentType: 'application/json; charset=utf-8',
        description: 'Formats synthetic records into structured JSON with embedded metadata or flat record arrays.',
      },
      {
        format: 'sql',
        endpoint: '/api/export/sql',
        method: 'POST',
        specification: 'PostgreSQL DDL + Batch DML',
        contentType: 'application/sql; charset=utf-8',
        description: 'Generates CREATE TABLE schema inference and multi-row INSERT INTO PostgreSQL import scripts.',
      },
    ],
  });
}

router.get('/', getExportMetadata);
router.get('/logs', getAuditLogs);
router.post('/csv', exportCsv);
router.post('/json', exportJson);
router.post('/sql', exportSql);

export default router;
