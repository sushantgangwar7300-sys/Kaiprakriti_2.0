const media=(key:string,width=828)=>'/media/'+key+'-'+width+'.webp';
export const V14_MEDIA = {
  hills:media('hills'),topic0:media('cbam'),topic1:media('brsr'),topic6:media('ghg'),topic5:media('carbon'),topic4:media('academy'),
} as const;
export const mediaSrcSet=(src:string)=>src.startsWith('/media/')&&src.endsWith('-828.webp')?[320,640,828,1280].map(w=>src.replace('-828.webp','-'+w+'.webp')+' '+(w===1280&&!src.includes('/hills-')?1200:w)+'w').join(', '):undefined;
