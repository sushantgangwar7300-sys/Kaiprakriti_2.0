import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PublicRoute } from '../src/PublicRoute';
import { ROUTES } from '../src/seo/routes.mjs';
export function renderPublic(path:string):string {
 if(!Object.hasOwn(ROUTES,path))throw Error('Only public allowlisted routes can be rendered.');
 return renderToStaticMarkup(<PublicRoute pathname={path} onNavigate={()=>{}}/>);
}
