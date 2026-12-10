package com.josemaria.tablet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Abre el panel al encender la tablet. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Intent i = new Intent(context, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(i);
    }
}
