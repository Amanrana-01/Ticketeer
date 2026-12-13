import { Router, type RequestHandler } from 'express';
import { requireAdmin } from '../middleware/auth';
import type { EventService } from '../services/eventService';
import { optionalDateQuery, optionalNumberQuery, parseId } from '../validation';

const queryString = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** /api/events — every route requires authentication; mutations require admin. */
export function eventRoutes(eventService: EventService, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (_req, res) => {
    res.json(eventService.listUpcoming());
  });

  // Declared before '/:id' routes so "search" is never treated as an id.
  router.get('/search', (req, res) => {
    const q = req.query;
    res.json(
      eventService.search({
        name: queryString(q.name),
        venue: queryString(q.venue),
        category: queryString(q.category),
        from: optionalDateQuery(q.from, 'from'),
        to: optionalDateQuery(q.to, 'to'),
        minPrice: optionalNumberQuery(q.minPrice, 'minPrice'),
        maxPrice: optionalNumberQuery(q.maxPrice, 'maxPrice'),
      }),
    );
  });

  router.get('/:id', (req, res) => {
    res.json(eventService.getById(parseId(req.params.id)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(eventService.create(req.body ?? {}));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(eventService.update(parseId(req.params.id), req.body ?? {}));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    eventService.delete(parseId(req.params.id));
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    res.json(eventService.addSeats(parseId(req.params.id), req.body?.seats));
  });

  return router;
}
