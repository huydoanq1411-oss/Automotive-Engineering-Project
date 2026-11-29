try{
  const response=await fetch('./assets/city-assets.json');
  if(!response.ok)throw new Error('Không đọc được danh mục model');
  window.CityAssets=await response.json();
  await import('./city-adas.js');
  await import('./city-core.js');
  await import('./city-motion.js');
  await import('./city-audio.js');
  await import('./city-scene.js');
}catch(error){
  console.error('Không khởi tạo được thành phố:',error);
  document.getElementById('loading').textContent=`Không mở được thành phố: ${error.message}. Hãy chạy qua HTTP server rồi tải lại trang.`;
  document.getElementById('asset-status').textContent='Khởi tạo chưa hoàn tất';
}
