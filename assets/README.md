# 静海基地素材

所有纹理构建时内嵌。地球影像来自 Three.js 行星示例，云图使用原图透明度合成，夜灯转为灰度强度图。

- [earth_atmos_2048.jpg](https://github.com/mrdoob/three.js/blob/dev/examples/textures/planets/earth_atmos_2048.jpg) → earth-day.jpg
- [earth_clouds_1024.png](https://threejs.org/examples/textures/planets/earth_clouds_1024.png) → earth_clouds_1024.jpg
- [earth_lights_2048.png](https://threejs.org/examples/textures/planets/earth_lights_2048.png) → earth_lights_2048.jpg

岩土来自 Poly Haven 的 [CC0 纹理库](https://polyhaven.com/license)，使用 1K 漫反射图与 OpenGL 法线图。漫反射经过灰度和对比度处理，模拟月面砂砾和断岩。

- [Gravelly Sand](https://polyhaven.com/a/gravelly_sand) → regolith.jpg、regolith-normal.jpg
- [Aerial Rocks 04](https://polyhaven.com/a/aerial_rocks_04) → basalt.jpg、basalt-normal.jpg

height.png 和 highlands.jpg 是为本场景生成的一对地形贴图。约 3.6 公里的方形区域使用多层脊状噪声、弧形山脊与撞击坑合成。前者的红绿通道存储高程高低字节，后者的红绿通道存储表面法线的水平分量，蓝通道存储地形遮蔽。场景中的设施、载具、标识、舱板与控制台均由代码构建。

galaxy.jpg 合成了 NASA 两幅银道坐标影像，分别呈现星点和弥散的银河亮度。来源为 [Deep Star Maps](https://svs.gsfc.nasa.gov/3895/) 的 starmap_g4k.jpg 和 [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) 的 milkyway_2020_4k_gal_print.jpg。可视化由 Ernie Wright 制作。Credit: NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC.
