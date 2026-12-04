<?php
/**
 * Plugin Name: Headless Revalidate
 * Description: Tells the Next.js frontend to refresh a page when a post or page is published, updated or removed.
 * Version: 0.2.0
 *
 * Add to wp-config.php:
 *   define('HEADLESS_REVALIDATE_URL', 'https://next.cityquest.lt/api/revalidate/');
 *   define('HEADLESS_REVALIDATE_SECRET', 'same value as REVALIDATE_SECRET in Next.js');
 *   define('HEADLESS_SITE_ID', 'cityquest');
 */

if (!defined('ABSPATH')) {
    exit;
}

function headless_revalidate_notify($post) {
    if (!defined('HEADLESS_REVALIDATE_URL') || !defined('HEADLESS_REVALIDATE_SECRET') || !defined('HEADLESS_SITE_ID')) {
        return;
    }
    if (!$post || !in_array($post->post_type, array('post', 'page'), true)) {
        return;
    }

    $categories = wp_get_post_categories($post->ID, array('fields' => 'slugs'));

    wp_remote_post(HEADLESS_REVALIDATE_URL, array(
        'timeout'  => 3,
        'blocking' => false, // never slow down the editor
        'headers'  => array(
            'Content-Type'        => 'application/json',
            'x-revalidate-secret' => HEADLESS_REVALIDATE_SECRET,
        ),
        'body'     => wp_json_encode(array(
            'site'       => HEADLESS_SITE_ID,
            'slug'       => $post->post_name,
            'path'       => wp_make_link_relative(get_permalink($post)),
            'categories' => is_array($categories) ? array_values($categories) : array(),
        )),
    ));
}

// Fires on publish, update of a published post, unpublish and trash.
add_action('transition_post_status', function ($new_status, $old_status, $post) {
    if ($new_status === 'publish' || $old_status === 'publish') {
        headless_revalidate_notify($post);
    }
}, 10, 3);
