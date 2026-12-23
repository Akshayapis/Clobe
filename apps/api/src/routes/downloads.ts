import { Router } from 'express';
import { buildZipBuffer } from '../utils/zipBuilder.js';

export const downloadsRouter = Router();

downloadsRouter.get('/gurupay-woocommerce.zip', (_req, res) => {
  const zip = buildZipBuffer([
    {
      name: 'gurupay-woocommerce/gurupay-woocommerce.php',
      content: `<?php
/**
 * Plugin Name: GuruPay (UPI) for WooCommerce
 * Description: Automated UPI payment gateway for WooCommerce powered by GuruPay Gateway.
 * Version: 1.0.0
 * Requires PHP: 7.4
 */
if (!defined('ABSPATH')) exit;

add_filter('woocommerce_payment_gateways', function($gateways) {
    $gateways[] = 'WC_GuruPay_Gateway';
    return $gateways;
});

add_action('plugins_loaded', function() {
    if (!class_exists('WC_Payment_Gateway')) return;
    class WC_GuruPay_Gateway extends WC_Payment_Gateway {
        public function __construct() {
            $this->id = 'gurupay_upi';
            $this->method_title = 'GuruPay (UPI)';
            $this->title = 'UPI (PhonePe, Paytm, GPay, Any App)';
            $this->has_fields = false;
            $this->init_form_fields();
            $this->init_settings();
            $this->api_key = $this->get_option('api_key');
            $this->api_base = rtrim($this->get_option('api_base', 'http://localhost:4000/api'), '/');
            add_action('woocommerce_update_options_payment_gateways_' . $this->id, [$this, 'process_admin_options']);
        }
        public function init_form_fields() {
            $this->form_fields = [
                'enabled' => ['title' => 'Enable', 'type' => 'checkbox', 'label' => 'Enable GuruPay UPI', 'default' => 'yes'],
                'api_key' => ['title' => 'API Key', 'type' => 'password', 'description' => 'Copy gurukey_ from GuruPay Dashboard -> API Keys'],
                'api_base' => ['title' => 'API Base URL', 'type' => 'text', 'default' => 'http://localhost:4000/api'],
            ];
        }
        public function process_payment($order_id) {
            $order = wc_get_order($order_id);
            $resp = wp_remote_post($this->api_base . '/create-order', [
                'headers' => ['Content-Type' => 'application/json'],
                'body' => wp_json_encode([
                    'api_key' => $this->api_key,
                    'amount' => number_format((float)$order->get_total(), 2, '.', ''),
                    'order_id' => 'WC_' . $order->get_id() . '_' . time(),
                    'customer_mobile' => $order->get_billing_phone(),
                    'success_url' => $this->get_return_url($order),
                    'failed_url' => wc_get_checkout_url(),
                ]),
            ]);
            $data = json_decode(wp_remote_retrieve_body($resp), true);
            if (!empty($data['payment_url'])) {
                return ['result' => 'success', 'redirect' => $data['payment_url']];
            }
            wc_add_notice($data['message'] ?? 'GuruPay order failed', 'error');
            return ['result' => 'failure'];
        }
    }
});
`,
    },
    {
      name: 'gurupay-woocommerce/README.txt',
      content: 'GuruPay WooCommerce Plugin v1.0.0\n1. Upload ZIP via WP Admin -> Plugins -> Add New -> Upload Plugin.\n2. Activate and open WooCommerce -> Settings -> Payments -> GuruPay (UPI).\n3. Paste your gurukey_ API key and set API Base URL.\n',
    },
  ]);

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="gurupay-woocommerce.zip"');
  res.send(zip);
});

downloadsRouter.get('/gurupay-wordpress.zip', (_req, res) => {
  const zip = buildZipBuffer([
    {
      name: 'gurupay-wordpress/gurupay-wordpress.php',
      content: `<?php
/**
 * Plugin Name: GuruPay Payment Shortcode
 * Description: Embed UPI payment buttons anywhere with [gurupay_payment amount="499" title="Course"].
 * Version: 1.0.0
 */
if (!defined('ABSPATH')) exit;

add_shortcode('gurupay_payment', function($atts) {
    $a = shortcode_atts(['amount' => '100', 'title' => 'Pay with UPI', 'button' => 'Pay Now'], $atts);
    $label = esc_html($a['button'] . ' — ₹' . $a['amount']);
    $title = esc_html($a['title']);
    return "<form method='post' class='gurupay-box'><strong>{$title}</strong><input type='hidden' name='gp_amount' value='" . esc_attr($a['amount']) . "' /><button type='submit'>{$label}</button></form>";
});
`,
    },
    {
      name: 'gurupay-wordpress/README.txt',
      content: 'GuruPay WordPress Plugin v1.0.0\nShortcodes:\n[gurupay_payment amount="499" title="Consultation Fee"]\n[gurupay_payment title="Donation" min="10"]\n',
    },
  ]);

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="gurupay-wordpress.zip"');
  res.send(zip);
});

downloadsRouter.get('/gurupay-whmcs.zip', (_req, res) => {
  const zip = buildZipBuffer([
    {
      name: 'modules/gateways/gurupay.php',
      content: `<?php
if (!defined("WHMCS")) die("This file cannot be accessed directly");
function gurupay_MetaData() {
    return ['DisplayName' => 'GuruPay - UPI Payment Gateway', 'APIVersion' => '1.3'];
}
function gurupay_config() {
    return [
        'FriendlyName' => ['Type' => 'System', 'Value' => 'GuruPay - UPI Payment Gateway'],
        'apiKey' => ['FriendlyName' => 'API Key', 'Type' => 'password', 'Size' => '48'],
        'apiBase' => ['FriendlyName' => 'API Base URL', 'Type' => 'text', 'Size' => '64', 'Default' => 'http://localhost:4000/api'],
    ];
}
function gurupay_link($params) {
    $payload = json_encode([
        'api_key' => $params['apiKey'],
        'amount' => $params['amount'],
        'order_id' => 'WHMCS_' . $params['invoiceid'] . '_' . time(),
        'success_url' => $params['returnurl'],
        'failed_url' => $params['returnurl'],
    ]);
    $ch = curl_init(rtrim($params['apiBase'], '/') . '/create-order');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => ['Content-Type: application/json']]);
    $data = json_decode(curl_exec($ch), true);
    curl_close($ch);
    $url = htmlspecialchars($data['payment_url'] ?? '#');
    return '<a href="' . $url . '" class="btn btn-primary">Pay ₹' . htmlspecialchars($params['amount']) . ' via UPI</a>';
}
`,
    },
    {
      name: 'modules/gateways/callback/gurupay.php',
      content: `<?php
require_once __DIR__ . '/../../../init.php';
$data = json_decode(file_get_contents('php://input'), true);
if (($data['status'] ?? '') === 'Success') {
    http_response_code(200);
    echo json_encode(['status' => 'ok', 'utr' => $data['utr'] ?? '']);
    exit;
}
http_response_code(200);
echo json_encode(['status' => 'ignored']);
`,
    },
    {
      name: 'README.txt',
      content: 'GuruPay WHMCS Module v1.3.0\nUpload modules/ folder into your WHMCS root and enable GuruPay - UPI Payment Gateway.\n',
    },
  ]);

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="gurupay-whmcs.zip"');
  res.send(zip);
});
