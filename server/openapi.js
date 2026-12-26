// Describes the API. Swagger UI shows this at /api-docs
const body = (properties) => ({ required: true, content: { 'application/json': { schema: { type: 'object', required: Object.keys(properties), properties } } } });
const res = (description) => ({ description });
const security = [{ bearerAuth: [] }];
const number = (example) => ({ type: 'integer', minimum: 1, example });
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
const credentials = body({ email: { type: 'string', example: 'ali@example.com' }, password: { type: 'string', minLength: 8, example: 'Passw0rd!' } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Pharmacy Distribution API', version: '1.0.0', description: 'Warehouse stock and deliveries to pharmacies' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/auth/register': { post: { tags: ['Accounts'], summary: 'Create an account', requestBody: credentials,
      responses: { 201: res('Token returned'), 400: res('Validation error'), 409: res('Email already registered') } } },
    '/api/auth/login': { post: { tags: ['Accounts'], summary: 'Log in', requestBody: credentials,
      responses: { 200: res('Token returned'), 401: res('Wrong email or password') } } },
    '/api/medicines': { get: { tags: ['Warehouse'], summary: 'List medicines and stock', security, responses: { 200: res('Array of medicines'), 401: res('Not logged in') } } },
    '/api/medicines/{id}/restock': { post: { tags: ['Warehouse'], summary: 'Add packs to a rack', security, parameters: id, requestBody: body({ quantity: number(20) }),
      responses: { 200: res('New stock'), 400: res('Bad quantity'), 401: res('Not logged in'), 404: res('Not found'), 409: res('Rack is full') } } },
    '/api/pharmacies': { get: { tags: ['Warehouse'], summary: 'List pharmacies', security, responses: { 200: res('Array of pharmacies'), 401: res('Not logged in') } } },
    '/api/orders': {
      get: { tags: ['Orders'], summary: 'List orders', security, responses: { 200: res('Array of orders'), 401: res('Not logged in') } },
      post: { tags: ['Orders'], summary: 'Send medicine to a pharmacy', security, requestBody: body({ medicineId: number(1), pharmacyId: number(1), quantity: number(20) }),
        responses: { 201: res('Order created'), 400: res('Bad quantity'), 401: res('Not logged in'), 404: res('Not found'), 409: res('Not enough stock') } } },
    '/api/orders/{id}/deliver': { patch: { tags: ['Orders'], summary: 'Mark an order as delivered', security, parameters: id,
      responses: { 200: res('Delivered'), 401: res('Not logged in'), 404: res('No such order on the way') } } },
  },
};
