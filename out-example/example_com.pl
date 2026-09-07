% proloq fact base — distilled from https://example.com/
% viewport(1280, 720).

el(heading_example_domain, h1, heading).
text(heading_example_domain, 'Example Domain').
visible(heading_example_domain, true).
box(heading_example_domain, 256, 108, 768, 33).
style(heading_example_domain, 'color', 'rgb(0, 0, 0)').
style(heading_example_domain, 'background-color', 'rgba(0, 0, 0, 0)').
style(heading_example_domain, 'font-size', '24px').
style(heading_example_domain, 'font-family', 'system-ui, sans-serif').
style(heading_example_domain, 'font-weight', '700').
style(heading_example_domain, 'display', 'block').
style(heading_example_domain, 'visibility', 'visible').
style(heading_example_domain, 'opacity', '1').
style(heading_example_domain, 'border-radius', '0px').
style(heading_example_domain, 'border-width', '0px').
style(heading_example_domain, 'text-align', 'start').

el(p_this_domain_is_for_use_in_documentation_, p, _).
text(p_this_domain_is_for_use_in_documentation_, 'This domain is for use in documentation examples without needing permission. Avoid use in operations.').
visible(p_this_domain_is_for_use_in_documentation_, true).
box(p_this_domain_is_for_use_in_documentation_, 256, 157, 768, 44).
style(p_this_domain_is_for_use_in_documentation_, 'color', 'rgb(0, 0, 0)').
style(p_this_domain_is_for_use_in_documentation_, 'background-color', 'rgba(0, 0, 0, 0)').
style(p_this_domain_is_for_use_in_documentation_, 'font-size', '16px').
style(p_this_domain_is_for_use_in_documentation_, 'font-family', 'system-ui, sans-serif').
style(p_this_domain_is_for_use_in_documentation_, 'font-weight', '400').
style(p_this_domain_is_for_use_in_documentation_, 'display', 'block').
style(p_this_domain_is_for_use_in_documentation_, 'visibility', 'visible').
style(p_this_domain_is_for_use_in_documentation_, 'opacity', '1').
style(p_this_domain_is_for_use_in_documentation_, 'border-radius', '0px').
style(p_this_domain_is_for_use_in_documentation_, 'border-width', '0px').
style(p_this_domain_is_for_use_in_documentation_, 'text-align', 'start').

el(link_learn_more, a, link).
text(link_learn_more, 'Learn more').
visible(link_learn_more, true).
box(link_learn_more, 256, 217, 87, 22).
style(link_learn_more, 'color', 'rgb(51, 68, 136)').
style(link_learn_more, 'background-color', 'rgba(0, 0, 0, 0)').
style(link_learn_more, 'font-size', '16px').
style(link_learn_more, 'font-family', 'system-ui, sans-serif').
style(link_learn_more, 'font-weight', '400').
style(link_learn_more, 'display', 'inline').
style(link_learn_more, 'visibility', 'visible').
style(link_learn_more, 'opacity', '1').
style(link_learn_more, 'border-radius', '0px').
style(link_learn_more, 'border-width', '0px').
style(link_learn_more, 'text-align', 'start').

el(p, p, _).
visible(p, true).
box(p, 256, 217, 768, 22).
style(p, 'color', 'rgb(0, 0, 0)').
style(p, 'background-color', 'rgba(0, 0, 0, 0)').
style(p, 'font-size', '16px').
style(p, 'font-family', 'system-ui, sans-serif').
style(p, 'font-weight', '400').
style(p, 'display', 'block').
style(p, 'visibility', 'visible').
style(p, 'opacity', '1').
style(p, 'border-radius', '0px').
style(p, 'border-width', '0px').
style(p, 'text-align', 'start').

el(div, div, _).
visible(div, true).
box(div, 256, 108, 768, 131).
style(div, 'color', 'rgb(0, 0, 0)').
style(div, 'background-color', 'rgba(0, 0, 0, 0)').
style(div, 'font-size', '16px').
style(div, 'font-family', 'system-ui, sans-serif').
style(div, 'font-weight', '400').
style(div, 'display', 'block').
style(div, 'visibility', 'visible').
style(div, 'opacity', '0.8').
style(div, 'border-radius', '0px').
style(div, 'border-width', '0px').
style(div, 'text-align', 'start').

% hierarchy
child(p, link_learn_more).
child(div, heading_example_domain).
child(div, p_this_domain_is_for_use_in_documentation_).
child(div, p).
