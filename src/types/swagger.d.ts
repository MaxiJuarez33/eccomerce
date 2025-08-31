declare module 'swagger-ui-express' {
  import { RequestHandler } from 'express';
  interface JsonObject { [key: string]: any }
  export const serve: RequestHandler[];
  export function setup(document: JsonObject, options?: any): RequestHandler;
  export default { serve, setup };
}

declare module 'swagger-jsdoc' {
  interface SwaggerDefinition { [key: string]: any }
  interface Options {
    definition: SwaggerDefinition;
    apis: string[];
  }
  function swaggerJSDoc(options: Options): any;
  namespace swaggerJSDoc {}
  export = swaggerJSDoc;
}