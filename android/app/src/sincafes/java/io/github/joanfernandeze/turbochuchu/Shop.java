package io.github.joanfernandeze.turbochuchu;

import android.app.Activity;

import java.util.function.Consumer;

/** La versión sin «Invítame a un café»: no hay nada que comprar ni con quién hablar. */
final class Shop {
    static final boolean CAFES = false;

    Shop(Activity activity, Consumer<String> send) { }

    void ready() { }

    void resumed() { }

    void refresh() { }

    void buy(String id) { }

    void close() { }
}
