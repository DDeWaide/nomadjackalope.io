"""every shape on contact sheets, /tmp/mw/S_GROUP.png:  python3 meshes_look.py [groups] [lod=1 open=1 real=1 suf=_x ...]"""
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meshes_sheet import shots
G=dict(
 jars='peanutbutter,jam,jelly,masonjar,candle,yogurt,icecream,ramen,oats,salt,vitamins,deodorant,milk,bleach,detergent',
 jugs='motoroil,antifreeze,kittylitter,watergal,vinegar,oatmilk,ojuice,broth,eggs,cheese,pizza,cola,water24,papertowel,toiletpaper',
 boxes='diapers,flour,sugar,bread,chips,peasfrozen,beansdry,candy,cotton,skewers,hotdogs,tortilla,sponge,curtain,jerky',
 bags='babyfood,ziptie,socks,rice,charcoal,soil,sand,dogfood,gravel,ice,chocolate,groundbeef,chicken,strawberry,salad',
 blist='yeast,batteryaa,batteryd,mousetrap,toothbrush,floss,marker,glue,walkie,watertabs,strawfilter,fishline,paracord,mushroom,cereal',
 box2='butter,matches,pasta,nails,foil,toothpaste,herbs,bucket,mop,broom,trashcan,firstaid,wipes,coffeefilter,pot',
 kit='pan,kettle,knife,scissors,canopener,bowls,strainer,funnel,pitcher,jars,foodstorage,cooler,thermos,mug,cuttingboard',
 home='pillow,blanket,sheets,towel,hoodie,tshirt,comforter,airbed,rug,lamp,fan,mirror,storagetote,crate,sidetable',
 home2='chairfold,spacheater,novel,gardenbook,notebook,magazine,paperream,cards,boardgame,ducttape,bricks,teddy,ball,basketball,waterblaster',
 elec='kiddiepool,scooter,radio,powerbank,extension,speaker,smokealarm,headphones,hammer,saw,drill,screwdriver,wrench,crowbar,utilityknife',
 tool='rope,wire,hose,jumpercables,caulk,lumber,plywood,pvc,tarp,gloves,worklight,ladder,extinguisher,carbattery,inverter',
 camp='tire,flashlight,headlamp,lantern,stove,propane,firewood,lighter,grill,firepit,campchair,bike,dumbbell,yogamat,bat',
 cloth='poolnoodle,backpack,jacket,raincoat,beanie,seedtomato,planter,trough,wateringcan,trowel,shovel,solarlight,solarpanel,compostbin,rainbarrel',
 made='petbed,aquarium,tent,sleepingbag,airbedup,tentup,tarpup,cardboard,cardsheet,pallet,soilheap,ash,coalbit,slop,bagone',
 made2='seedling,tprollone,tealightone,flamecard,ring,disc,puddle,duct,cord,gravelheap,plank,sheetdrape,cartbody,cartwheel,basket',
 prod='apple,orange,lemon,avocado,tomato,potato,sweetpotato,onion,garlic,carrot,broccoli,lettuce,pepper,cucumber,corn',
 prod2='banana,pumpkin,watermelon,pineapple,grapes,mushroom,strawberry,salad,herbs,seedling',
 crop1=','.join(f'crop_{c}_{s}' for c in ('tomato','lettuce','bean','carrot','squash') for s in range(3)),
 crop2=','.join(f'crop_{c}_{s}' for c in ('radish','potato','herb','corn','berry') for s in range(3)),
 crop3=','.join(f'crop_{c}_{s}' for c in ('onion','mushroom','sunflower') for s in range(3))+',x_cloth,x_sheet,x_film,x_foil,x_drape,x_cap',
 raw='x_capcloth,x_tube,x_rope,x_ring,x_band,x_stick,x_soilr,x_soilq,x_grain,x_water,x_cuplow,x_cuptop,x_tin,x_flame,x_log,x_scraps,x_slices,x_strip,pricetag,lighter')
a=[x for x in sys.argv[1:] if '=' not in x]; kw=dict(x.split('=') for x in sys.argv[1:] if '=' in x); suf=kw.pop('suf','')
if __name__=='__main__': shots([(f'/tmp/mw/S_{k}{suf}.png',v,kw) for k,v in G.items() if not a or k in a])
