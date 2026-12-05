"""Shared render settings for Blender build scripts.

`--factory-startup` resets preferences to CPU rendering, so a build script must
opt back in to the GPU. Import from a script in this folder:

    import os, sys; sys.path.insert(0, os.path.dirname(__file__))
    from quality import final_render, preview_render
"""
import bpy


def use_gpu():
    """Enable every GPU device Cycles finds (Metal on Apple Silicon). Returns the device type or 'CPU'."""
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = backend
        except TypeError:
            continue  # backend not built into this Blender
        prefs.refresh_devices()
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for device in prefs.devices:
                device.use = device.type == backend
            bpy.context.scene.cycles.device = 'GPU'
            return backend
    bpy.context.scene.cycles.device = 'CPU'
    return 'CPU'


def _cycles(scene, width, height, samples, noise_threshold):
    scene.render.engine = 'CYCLES'
    device = use_gpu()
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = noise_threshold
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.denoising_use_gpu = device != 'CPU'
    scene.view_settings.view_transform = 'AgX'  # filmic highlight roll-off; Standard clips
    scene.view_settings.look = 'None'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_depth = '16'
    return device


def preview_render(scene=None, width=960, height=540):
    """Cheap review pass: same camera and look, few samples."""
    return _cycles(scene or bpy.context.scene, width, height, samples=64, noise_threshold=0.05)


def final_render(scene=None, width=1920, height=1080, samples=1024):
    """Final pass: adaptive sampling stops early on clean regions, OIDN removes residual noise."""
    return _cycles(scene or bpy.context.scene, width, height, samples=samples, noise_threshold=0.01)
