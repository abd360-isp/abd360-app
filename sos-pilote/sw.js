self.addEventListener('push',event=>{
  let data;try{data=event.data?.json();}catch{return;}
  if(data?.tag!=='abd360-sos-pilot'||data.title!=='SOS ABD360 • TEST') return;
  event.waitUntil(self.registration.showNotification('SOS ABD360 • TEST',{body:'Ouvrir ABD360 pour voir cet essai.',tag:'abd360-sos-pilot',icon:'/icon.png'}));
});
self.addEventListener('notificationclick',event=>{
  if(event.notification.tag!=='abd360-sos-pilot')return;
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL('/#/sos-essai',self.location.origin).href));
});
