
// Navegador real contra el Worker local; sin acceso a dominios externos.
import assert from 'node:assert/strict';
export async function probarNavegador({chromium,base,password,cookie}){
 const browser=await chromium.launch({headless:true});
 try{
  for(const colorScheme of ['light','dark'])for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
   const ctx=await browser.newContext({viewport,colorScheme});
   try{
    await ctx.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const page=await ctx.newPage();
    for(const path of ['/','/paginas-web.html']){
     await page.goto(base+path,{waitUntil:'domcontentloaded'});
     await page.evaluate(()=>{const s=document.querySelector('#paginas-web');for(const d of s.querySelectorAll('details'))if(d.classList.contains('servicio-desplegable')||d.id==='paquetes-demostraciones')d.open=true;});
     const cards=page.locator('#paginas-web .ejemplo-integrado .demo-cuerpo');assert.equal(await cards.count(),6);
     const colors=await cards.evaluateAll(nodes=>nodes.flatMap(n=>[...n.querySelectorAll(':scope > p, :scope > ul > li')].map(x=>({text:getComputedStyle(x).color,bg:getComputedStyle(n).backgroundColor,size:parseFloat(getComputedStyle(x).fontSize)}))));
     assert(colors.length>=12);for(const c of colors){assert.equal(c.text,'rgb(22, 32, 58)');assert.equal(c.bg,'rgb(255, 255, 255)');assert(c.size>=16);}
     console.log('OK contraste comercial '+path+' '+colorScheme+' '+viewport.width);
    }
   }finally{await ctx.close();}
  }

  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const context=await browser.newContext({viewport,acceptDownloads:true});
   try{
    await context.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===base||u.protocol==='blob:'||u.protocol==='data:'?route.continue():route.abort();});
    const page=await context.newPage();
    const host=page.locator('#crm-clientes');
    await page.goto(base+'/admin/',{waitUntil:'domcontentloaded'});
    await page.locator('#acceso').waitFor({state:'visible'});
    // Cookie sintética firmada por el mismo mecanismo que las pruebas API.
    await context.addCookies([{name:'lp3d_session',value:cookie.split('=').slice(1).join('='),url:base}]);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#panel').waitFor({state:'visible'});
    await page.locator('a[href="#titulo-clientes"]').click();
    await host.getByRole('button',{name:'Consultar clientes',exact:true}).click();
    await host.getByText('Cliente A',{exact:true}).waitFor();
    await host.getByText('Cliente B',{exact:true}).waitFor();
    await host.getByRole('button',{name:'Abrir ficha',exact:true}).first().click();
    await host.getByRole('button',{name:'Editar ficha',exact:true}).waitFor();
    const globalAgenda=host.locator('details').filter({has:page.getByText('Agenda comercial — todos los clientes',{exact:true})});
    await globalAgenda.locator('summary').click();
    await globalAgenda.getByText('Agenda actualizada.',{exact:true}).waitFor();
    const indicadores=host.locator('details').filter({has:page.getByText('Indicadores comerciales y oportunidades',{exact:true})});
    await indicadores.locator('summary').click();
    await indicadores.getByText('Indicadores actualizados.',{exact:true}).waitFor();
    await indicadores.getByText('TEST-A',{exact:false}).first().waitFor();
    const [download]=await Promise.all([page.waitForEvent('download'),indicadores.getByRole('button',{name:'Descargar directorio CSV'}).click()]);
    assert.equal(download.suggestedFilename(),'crm-clientes.csv');
    const ancho=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
    assert(ancho.scroll<=ancho.viewport+2,'Desbordamiento horizontal: '+JSON.stringify(ancho));
    await page.locator('#salir').click();
    await page.locator('#panel').waitFor({state:'hidden'});
    assert.equal(await host.getByText('Cliente A',{exact:true}).count(),0);
    assert.equal(await host.getByText('Indicadores comerciales y oportunidades',{exact:true}).count(),0);
    await context.addCookies([{name:'lp3d_session',value:cookie.split('=').slice(1).join('='),url:base}]);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#panel').waitFor({state:'visible'});
    await page.locator('a[href="#titulo-clientes"]').click();
    await host.getByText('Agenda comercial — todos los clientes',{exact:true}).waitFor({state:'visible'});
    await host.getByText('Indicadores comerciales y oportunidades',{exact:true}).waitFor({state:'visible'});
    console.log('OK navegador Chromium '+viewport.width+'x'+viewport.height+': directorio, agenda, indicadores, CSV, ancho y salida/reentrada');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
