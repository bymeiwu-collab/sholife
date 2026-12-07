UPDATE products SET story = '很多長輩的月曆格子太小，回診、吃藥、家人生日都寫不下。我們把一格放大、字體加粗，每格留了三行可以寫字，掛在客廳遠遠就看得到。' WHERE id = 'r03';
UPDATE products SET story = '我們觀察長輩的床邊：眼鏡、手機、遙控器常常散在被子裡。掛袋分成三格，各放一樣，伸手就摸得到，半夜也不用開燈找。' WHERE id = 'z04';
UPDATE products SET story = '爸媽出門常常一手拿傘、一手提菜，還要翻包包找悠遊卡。我們把拉鍊做大、口袋分格，斜背在身上，雙手都空出來。' WHERE id = 'o02';
UPDATE products SET story = '冷氣房和冬天的客廳，長輩常說腿涼。我們試了幾種布料，選了好洗、快乾、不起毛球的一款，蓋腿、披肩都可以。' WHERE id = 'c07';
INSERT OR IGNORE INTO bundles (id, name, intro, items, sort) VALUES ('b-bath', '浴室安心組', '浴室是家裡最容易滑的地方，從踩進去到走出來都照顧到。', 'b01,shoe,b02,g04', 1);
INSERT OR IGNORE INTO bundles (id, name, intro, items, sort) VALUES ('b-night', '夜間起身組', '半夜起床上廁所，從床邊到浴室一路都有光、有地方扶。', 'light,l02,z04,s07', 2);
INSERT OR IGNORE INTO bundles (id, name, intro, items, sort) VALUES ('b-warm', '暖暖過冬組', '寒流來的時候，讓手腳和膝蓋都是暖的。', 'blanket,c07,c08,cup', 3);
INSERT OR IGNORE INTO bundles (id, name, intro, items, sort) VALUES ('b-kitchen', '廚房省力組', '開瓶、開罐、端熱鍋，手沒什麼力氣也做得到。', 'opener,p02,k06,p03', 4);
