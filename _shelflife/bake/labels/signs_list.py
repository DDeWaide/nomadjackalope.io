# every sign: id -> (width mm, height mm, picture width px). The drawing is in signs.js, by the same id
S = {}
def a(i, w, h, px): S[i] = (w, h, px)
AISLES = [(1,-27.0),(2,-23.4),(3,-20.2),(4,-17.0),(5,-13.8),(6,-9.2),(7,-4.6),(8,-1.4),(9,1.8),(10,5.0),(11,10.0),(12,15.0),(13,18.2),(14,21.4),(15,24.6),(16,28.0)]
for n, x in AISLES: a(f'aisle{n}', 900, 600, 300)
for d in 'produce bakery dairy frozen pharmacy garden electronics home toys hardware camping checkout clothing pets grocery service restrooms'.split(): a('dept_' + d, 3000, 750, 500)
for n in range(1, 7): a(f'lane{n}', 400, 400, 128)
a('lane_closed', 500, 200, 200)
a('wordmark', 6000, 1500, 1000); a('wordmark_teal', 3000, 750, 500)
a('decal_welcome', 1200, 600, 400); a('decal_hours', 500, 760, 260); a('decal_push', 300, 120, 160); a('decal_pull', 300, 120, 160); a('decal_auto', 260, 260, 128)
a('exit', 600, 300, 256); a('exit_left', 600, 300, 256); a('exit_right', 600, 300, 256); a('fire_ext', 200, 300, 128); a('first_aid', 300, 300, 128); a('electrical', 250, 350, 150); a('wetfloor', 300, 600, 160); a('employees', 600, 300, 256); a('alarm_door', 600, 220, 256); a('no_smoking', 250, 250, 128); a('men', 200, 260, 110); a('women', 200, 260, 110); a('handwash', 250, 350, 200); a('forklift', 400, 300, 170); a('dock1', 400, 400, 110); a('dock2', 400, 400, 110); a('eyewash', 250, 300, 110); a('height', 900, 150, 256); a('evac', 420, 300, 300); a('capacity', 400, 260, 160)
a('note_water', 600, 420, 380); a('note_cash', 420, 300, 280); a('note_ladder', 216, 280, 320); a('note_closed', 600, 400, 340); a('note_sorry', 280, 216, 260); a('note_ice', 420, 300, 250); a('note_batteries', 420, 280, 250); a('note_help', 900, 500, 340); a('note_break', 216, 280, 280); a('note_meds', 280, 216, 250); a('note_missing', 216, 280, 280); a('note_tally', 160, 200, 170); a('note_generator', 280, 200, 240)
a('stock_a', 300, 120, 170); a('stock_b', 300, 120, 170); a('stock_c', 300, 120, 170); a('stock_d', 300, 120, 170); a('stock_e', 300, 120, 170); a('stock_f', 300, 120, 170); a('ship_label', 100, 150, 220); a('ship_label2', 100, 150, 220); a('box_goodacre', 450, 380, 260); a('box_clearfork', 450, 380, 260); a('box_plain', 450, 380, 260); a('box_tuffwell', 450, 380, 260); a('box_northfork', 450, 380, 260); a('box_fragile', 450, 380, 260); a('box_holloway', 450, 380, 260); a('box_hearthside', 450, 380, 260)
a('tv_off', 1100, 620, 380); a('tv_card', 130, 180, 170); a('tablet_off', 250, 170, 200); a('tablet_card', 130, 100, 170); a('sale_card', 280, 180, 230); a('sale_card2', 280, 180, 230); a('hang_low', 600, 400, 256); a('register_screen', 300, 220, 200); a('cart_plate', 180, 60, 170); a('basket_logo', 200, 80, 170)
a('poster_harvest', 610, 914, 330); a('poster_circle', 610, 914, 300); a('poster_camp', 610, 914, 330); a('poster_jobs', 430, 560, 250); a('poster_safety', 430, 560, 270); a('poster_flyer', 280, 430, 270)
for i in range(1, 9): a(f'mag{i}', 210, 280, 230)
# round two: shelf cards and a header board for the end of an aisle, one for each department
a('soldout', 200, 130, 220); a('soldout2', 200, 130, 220); a('limit2', 200, 130, 220); a('limit2_hand', 220, 160, 220); a('back_soon', 200, 130, 200); a('clearance', 300, 130, 220); a('unit_empty', 300, 90, 200); a('take_one', 200, 130, 200)
for d in 'grocery produce dairy frozen snacks drinks household pharmacy beauty baby pets home kitchen toys books office electronics hardware auto camping garden clothing'.split(): a('end_' + d, 900, 230, 330)
