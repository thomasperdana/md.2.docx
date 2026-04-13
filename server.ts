import express from 'express';
import { createServer as createViteServer } from 'vite';
import { marked } from 'marked';
// @ts-ignore
import HTMLtoDOCX from 'html-to-docx';
import path from 'path';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for large markdown files
  app.use(express.json({ limit: '50mb' }));

  // API Route for conversion
  app.post('/api/convert', async (req, res) => {
    try {
      const { markdown } = req.body;
      if (!markdown) {
        return res.status(400).json({ error: 'Markdown content is required' });
      }

      // Convert Markdown to HTML
      const html = await marked.parse(markdown);
      
      // Convert HTML to DOCX Buffer
      const fileBuffer = await HTMLtoDOCX(html, null, {
        table: { row: { cantSplit: true } },
        footer: true,
        pageNumber: true,
      });

      // Send the file back
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', 'attachment; filename="converted.docx"');
      res.send(fileBuffer);
    } catch (error) {
      console.error('Conversion error:', error);
      res.status(500).json({ error: 'Failed to convert document' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
