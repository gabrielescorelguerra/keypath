package app.keypath;

import android.content.Context;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Teclado MIDI no app Android. O WebView do Android não tem Web MIDI, então as notas
 * chegam pela API nativa (android.media.midi) e são repassadas ao JavaScript como bytes
 * MIDI crus: o app as interpreta exatamente como as do navegador.
 */
@CapacitorPlugin(name = "KeyPathMidi")
public class MidiPlugin extends Plugin {

    private MidiManager manager;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<Integer, MidiDevice> open = new HashMap<>();
    private final Map<Integer, List<MidiOutputPort>> ports = new HashMap<>();
    private boolean started = false;

    private final MidiManager.DeviceCallback callback = new MidiManager.DeviceCallback() {
        @Override
        public void onDeviceAdded(MidiDeviceInfo info) {
            openDevice(info);
        }

        @Override
        public void onDeviceRemoved(MidiDeviceInfo info) {
            closeDevice(info.getId());
            notifyDevices();
        }
    };

    @Override
    public void load() {
        Context context = getContext();
        if (context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI)) {
            manager = (MidiManager) context.getSystemService(Context.MIDI_SERVICE);
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", manager != null);
        call.resolve(result);
    }

    /** Abre todos os teclados conectados e passa a acompanhar os que entram e saem. */
    @PluginMethod
    public void start(PluginCall call) {
        if (manager == null) {
            call.reject("MIDI indisponível neste aparelho");
            return;
        }
        if (!started) {
            started = true;
            manager.registerDeviceCallback(callback, handler);
            for (MidiDeviceInfo info : manager.getDevices()) openDevice(info);
        }
        JSObject result = new JSObject();
        result.put("devices", deviceList());
        call.resolve(result);
    }

    private void openDevice(MidiDeviceInfo info) {
        if (info.getOutputPortCount() == 0 || open.containsKey(info.getId())) return;
        manager.openDevice(info, device -> {
            if (device == null) return;
            final int id = info.getId();
            open.put(id, device);
            List<MidiOutputPort> list = new ArrayList<>();
            for (int port = 0; port < info.getOutputPortCount(); port++) {
                MidiOutputPort output = device.openOutputPort(port);
                if (output == null) continue;
                output.connect(new MidiReceiver() {
                    @Override
                    public void onSend(byte[] msg, int offset, int count, long timestamp) {
                        JSArray data = new JSArray();
                        for (int i = offset; i < offset + count; i++) data.put(msg[i] & 0xff);
                        JSObject event = new JSObject();
                        event.put("id", String.valueOf(id));
                        event.put("data", data);
                        handler.post(() -> notifyListeners("message", event));
                    }
                });
                list.add(output);
            }
            ports.put(id, list);
            notifyDevices();
        }, handler);
    }

    private void closeDevice(int id) {
        List<MidiOutputPort> list = ports.remove(id);
        if (list != null) {
            for (MidiOutputPort output : list) {
                try {
                    output.close();
                } catch (IOException ignored) {
                    // O aparelho já foi desconectado.
                }
            }
        }
        MidiDevice device = open.remove(id);
        if (device != null) {
            try {
                device.close();
            } catch (IOException ignored) {
                // Idem.
            }
        }
    }

    private JSArray deviceList() {
        JSArray devices = new JSArray();
        for (MidiDevice device : open.values()) {
            MidiDeviceInfo info = device.getInfo();
            Bundle props = info.getProperties();
            String name = props.getString(MidiDeviceInfo.PROPERTY_NAME);
            if (name == null) name = props.getString(MidiDeviceInfo.PROPERTY_PRODUCT);
            String maker = props.getString(MidiDeviceInfo.PROPERTY_MANUFACTURER);
            JSObject item = new JSObject();
            item.put("id", String.valueOf(info.getId()));
            item.put("name", name == null ? "Teclado MIDI" : name);
            item.put("manufacturer", maker == null ? "" : maker);
            devices.put(item);
        }
        return devices;
    }

    private void notifyDevices() {
        JSObject event = new JSObject();
        event.put("devices", deviceList());
        notifyListeners("devices", event);
    }

    @Override
    protected void handleOnDestroy() {
        if (manager != null && started) manager.unregisterDeviceCallback(callback);
        for (Integer id : new ArrayList<>(open.keySet())) closeDevice(id);
    }
}
