<?php
/**
 * Plugin Name: Headless Revalidate
 * Description: Tells the Next.js frontend to refresh a page when a post or page is published, updated or removed, and lists an author's posts for the frontend's author pages.
 * Version: 0.3.0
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

/**
 * Author archives for the frontend.
 *
 * Security plugins block the standard "author" query on the REST API to stop
 * username scans, so the frontend cannot ask WordPress for an author's posts.
 * This route answers only for authors who have published posts, and returns
 * only what the public author page already shows: display name, bio, post ids.
 *
 *   GET /wp-json/headless/v1/writer/{slug}?page=1&per_page=12
 */
add_action('rest_api_init', function () {
    register_rest_route('headless/v1', '/writer/(?P<slug>[a-z0-9_-]+)', array(
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'args'                => array(
            'page'     => array('default' => 1, 'sanitize_callback' => 'absint'),
            'per_page' => array('default' => 12, 'sanitize_callback' => 'absint'),
        ),
        'callback'            => function ($request) {
            $user = get_user_by('slug', $request['slug']);
            if (!$user || (int) count_user_posts($user->ID, 'post', true) === 0) {
                return new WP_Error('not_found', 'Not found', array('status' => 404));
            }
            $query = new WP_Query(array(
                'author'         => $user->ID,
                'post_type'      => 'post',
                'post_status'    => 'publish',
                'posts_per_page' => max(1, min(50, (int) $request['per_page'])),
                'paged'          => max(1, (int) $request['page']),
                'fields'         => 'ids',
            ));
            return array(
                'name'        => $user->display_name,
                'description' => (string) get_user_meta($user->ID, 'description', true),
                'ids'         => array_map('intval', $query->posts),
                'total_pages' => (int) $query->max_num_pages,
            );
        },
    ));
});
