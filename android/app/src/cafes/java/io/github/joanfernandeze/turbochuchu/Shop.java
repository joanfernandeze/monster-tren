package io.github.joanfernandeze.turbochuchu;

import android.app.Activity;
import android.content.SharedPreferences;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;

/**
 * «Invítame a un café»: compras de un solo pago que no se gastan, con Google Play. Todo se pide en el
 * hilo principal; lo que se sabe se manda al juego en JSON (ver js/bridge.js).
 *
 * Con Google Play no se habla hasta que un adulto abre «Apoyar» en la zona de padres. A partir de
 * entonces, también al abrir la app: puede haber un pago pendiente que confirmar o una devolución.
 */
final class Shop {
    static final boolean CAFES = true;

    /** Los mismos nombres que en js/support.js y en Play Console. */
    private static final List<String> IDS = Arrays.asList("cafe_pequeno", "cafe_grande", "cafe_merienda");

    private final Activity activity;
    private final Consumer<String> send;
    private final SharedPreferences prefs;
    private BillingClient client; // null hasta que hace falta
    private final Map<String, ProductDetails> products = new HashMap<>();
    private boolean connecting;

    Shop(Activity activity, Consumer<String> send) {
        this.activity = activity;
        this.send = send;
        prefs = activity.getSharedPreferences("apoyo", Activity.MODE_PRIVATE);
    }

    /** El juego ha cargado. */
    void ready() {
        if (prefs.getBoolean("abierta", false)) refresh();
    }

    /** La app vuelve a estar delante. */
    void resumed() {
        if (client == null) return;
        // Al cerrarse la ventana de pago también se pasa por aquí: no hay que borrar el aviso
        // («pendiente», «no se ha cobrado nada»), así que solo se miran las compras.
        if (client.isReady() && !products.isEmpty()) loadPurchases();
        else refresh();
    }

    private void connect() {
        if (connecting) return;
        if (client == null) {
            prefs.edit().putBoolean("abierta", true).apply();
            client = BillingClient.newBuilder(activity)
                    .setListener((result, purchases) -> activity.runOnUiThread(() -> bought(result, purchases)))
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .enableAutoServiceReconnection()
                    .build();
        }
        connecting = true;
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                activity.runOnUiThread(() -> {
                    connecting = false;
                    if (r.getResponseCode() == BillingResponseCode.OK) load();
                    else status("offline");
                });
            }

            @Override
            public void onBillingServiceDisconnected() {
                connecting = false; // se vuelve a conectar sola en la próxima consulta
            }
        });
    }

    /** Vuelve a preguntar precios y compras. */
    void refresh() {
        if (client != null && client.isReady()) load();
        else connect();
    }

    private void load() {
        loadProducts();
        loadPurchases();
    }

    private void loadProducts() {
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : IDS) {
            list.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(ProductType.INAPP).build());
        }
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                (r, found) -> activity.runOnUiThread(() -> {
                    if (r.getResponseCode() != BillingResponseCode.OK) {
                        status("offline");
                        return;
                    }
                    products.clear();
                    JSONObject prices = new JSONObject();
                    for (ProductDetails p : found.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = offer(p);
                        if (offer == null) continue;
                        products.put(p.getProductId(), p);
                        put(prices, p.getProductId(), offer.getFormattedPrice());
                    }
                    event("products", "prices", prices);
                    status(products.isEmpty() ? "offline" : "ready");
                }));
    }

    private static ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails p) {
        List<ProductDetails.OneTimePurchaseOfferDetails> offers = p.getOneTimePurchaseOfferDetailsList();
        return offers == null || offers.isEmpty() ? null : offers.get(0);
    }

    private void loadPurchases() {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(),
                (r, list) -> activity.runOnUiThread(() -> {
                    // Si falla la consulta, el juego se queda con lo que ya sabía.
                    if (r.getResponseCode() == BillingResponseCode.OK) owned(list);
                }));
    }

    void buy(String id) {
        ProductDetails p = products.get(id);
        ProductDetails.OneTimePurchaseOfferDetails offer = p == null ? null : offer(p);
        if (offer == null) {
            status("offline");
            refresh();
            return;
        }
        BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p);
        if (offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
        BillingResult r = client.launchBillingFlow(activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(Arrays.asList(item.build())).build());
        if (r.getResponseCode() == BillingResponseCode.OK) status("buying");
        else bought(r, null);
    }

    private void bought(BillingResult r, List<Purchase> list) {
        switch (r.getResponseCode()) {
            case BillingResponseCode.OK:
                boolean pending = false;
                if (list != null) for (Purchase p : list) pending |= p.getPurchaseState() == Purchase.PurchaseState.PENDING;
                status(pending ? "pending" : "ready");
                loadPurchases(); // la lista entera, con lo de antes
                break;
            case BillingResponseCode.ITEM_ALREADY_OWNED:
                status("ready");
                loadPurchases();
                break;
            case BillingResponseCode.USER_CANCELED:
                status("cancelled");
                break;
            default:
                status("error");
        }
    }

    private void owned(List<Purchase> list) {
        Set<String> ids = new LinkedHashSet<>();
        for (Purchase p : list) {
            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            for (Purchase.Product item : p.getProductsList()) ids.add(item.getProductId());
            // Hay que confirmar cada compra; si no, Google la devuelve a los tres días.
            if (!p.isAcknowledged()) {
                client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), done -> { });
            }
        }
        event("owned", "ids", new JSONArray(ids));
    }

    private void status(String s) {
        event("status", "status", s);
    }

    private void event(String type, String key, Object value) {
        JSONObject o = new JSONObject();
        put(o, "type", type);
        put(o, key, value);
        send.accept(o.toString());
    }

    private static void put(JSONObject o, String k, Object v) {
        try {
            o.put(k, v);
        } catch (JSONException e) {
            throw new IllegalStateException(e); // no pasa: las claves nunca son nulas
        }
    }

    void close() {
        if (client != null) client.endConnection();
    }
}
